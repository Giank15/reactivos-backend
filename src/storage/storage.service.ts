import {
  Injectable,
  Logger,
  InternalServerErrorException,
  OnModuleInit,
  BadRequestException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Client } from 'minio';
import { randomUUID } from 'crypto';

/** MIME → extensión. La extensión se deriva de aquí, nunca del nombre del cliente. */
const SAFE_EXT: Record<string, string> = {
  'application/pdf': 'pdf',
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'video/mp4': 'mp4',
  'video/webm': 'webm',
};

@Injectable()
export class StorageService implements OnModuleInit {
  private readonly logger = new Logger(StorageService.name);
  private readonly client!: Client;

  private readonly bucket: string = '';
  private readonly publicUrl: string = '';
  private readonly autoBucket: boolean = false;
  private readonly publicRead: boolean = false;
  private readonly disabled: boolean = false;

  private readonly managedPrefixes = ['media', 'avatars', 'branding'];
  private static readonly KEY_RE =
    /^[a-z0-9_-]{1,40}\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(pdf|jpg|png|webp|gif|mp4|webm)$/i;

  constructor(private readonly cfg: ConfigService) {
    const endpoint = cfg.get<string>('SILO_ENDPOINT');
    const accessKey = cfg.get<string>('SILO_ACCESS_KEY');
    const secretKey = cfg.get<string>('SILO_SECRET_KEY');
    const bucket = cfg.get<string>('SILO_BUCKET');
    const useSsl = cfg.get('SILO_USE_SSL') === 'true';

    const missing: string[] = [];
    if (!endpoint) missing.push('SILO_ENDPOINT');
    if (!accessKey) missing.push('SILO_ACCESS_KEY');
    if (!secretKey) missing.push('SILO_SECRET_KEY');
    if (!bucket) missing.push('SILO_BUCKET');

    if (missing.length > 0) {
      if (cfg.get('NODE_ENV') === 'production') {
        throw new Error(`Storage config error: missing ${missing.join(', ')}`);
      }
      this.logger.warn(`Storage disabled (dev): missing ${missing.join(', ')}`);
      this.disabled = true;
      return;
    }

    const url = new URL(endpoint!);
    const port = url.port
      ? Number(url.port)
      : useSsl ? 443 : 80;

    this.client = new Client({
      endPoint: url.hostname,
      port,
      useSSL: useSsl,
      accessKey: accessKey!,
      secretKey: secretKey!,
      region: cfg.get('SILO_REGION') || 'us-east-1',
    });

    this.bucket = bucket!;
    this.publicUrl = cfg.get<string>('SILO_PUBLIC_URL') || '';
    this.autoBucket = cfg.get('SILO_AUTO_BUCKET') === 'true';
    this.publicRead = cfg.get('SILO_PUBLIC_READ') === 'true';

    this.logger.log(
      `Storage ready: bucket=${this.bucket} endpoint=${url.hostname}:${port} ssl=${useSsl} publicRead=${this.publicRead}`,
    );
  }

  async onModuleInit(): Promise<void> {
    if (this.disabled || !this.autoBucket) return;

    try {
      const exists = await this.client.bucketExists(this.bucket);
      if (!exists) {
        await this.client.makeBucket(
          this.bucket,
          this.cfg.get('SILO_REGION') || 'us-east-1',
        );
        this.logger.log(`Bucket created: ${this.bucket}`);
      }

      if (this.publicRead) {
        const policy = {
          Version: '2012-10-17',
          Statement: [
            {
              Effect: 'Allow',
              Principal: { AWS: ['*'] },
              Action: ['s3:GetObject'],
              Resource: [`arn:aws:s3:::${this.bucket}/*`],
            },
          ],
        };
        await this.client.setBucketPolicy(this.bucket, JSON.stringify(policy));
        this.logger.log(`Public-read policy applied: ${this.bucket}`);
      }

      await Promise.all(this.managedPrefixes.map((p) => this.ensurePrefix(p)));
    } catch (err) {
      const e = err as Error;
      this.logger.error(`Bucket init failed: ${e.message}`, e.stack);
      if (this.cfg.get('NODE_ENV') === 'production') throw err;
    }
  }

  private async ensurePrefix(prefix: string): Promise<void> {
    const marker = `${prefix}/.keep`;
    try {
      await this.client.statObject(this.bucket, marker);
    } catch {
      await this.client.putObject(this.bucket, marker, Buffer.alloc(0), 0, {
        'Content-Type': 'application/octet-stream',
      });
      this.logger.log(`Prefix ensured: ${prefix}/`);
    }
  }

  async uploadFile(file: Express.Multer.File, folder: string): Promise<string> {
    if (this.disabled) {
      throw new InternalServerErrorException('Storage not configured');
    }
    if (!file.buffer) {
      throw new BadRequestException('File buffer missing (memory uploader required)');
    }

    const ext = SAFE_EXT[file.mimetype];
    if (!ext) {
      throw new BadRequestException(`Unsupported MIME type: ${file.mimetype}`);
    }

    const safeFolder = (folder.replace(/[^a-z0-9\-_]/gi, '').slice(0, 40) || 'general');
    const key = `${safeFolder}/${randomUUID()}.${ext}`;

    try {
      await this.client.putObject(
        this.bucket,
        key,
        file.buffer,
        file.size,
        {
          'Content-Type': file.mimetype,
          'Content-Disposition': 'attachment',
          'X-Content-Type-Options': 'nosniff',
        },
      );
      this.logger.log(`Uploaded: ${key} (${file.size}B, ${file.mimetype})`);

      // Si hay URL pública, la devolvemos; si no, el caller usa presigned.
      return this.publicUrl
        ? `${this.publicUrl.replace(/\/$/, '')}/${key}`
        : key;
    } catch (err) {
      const e = err as Error;
      this.logger.error(`Upload failed (${key}): ${e.message}`, e.stack);
      throw new InternalServerErrorException('Upload failed');
    }
  }

  /** Genera URL firmada temporal (para buckets privados). */
  async getPresignedUrl(key: string, expiresSec = 3600): Promise<string> {
    if (this.disabled) {
      throw new InternalServerErrorException('Storage not configured');
    }
    return this.client.presignedGetObject(this.bucket, key, expiresSec);
  }

  /** Devuelve la key si pertenece a este bucket y la generó uploadFile; si no, null. */
  private resolveManagedKey(urlOrKey: string): string | null {
    if (!urlOrKey) return null;

    let key = urlOrKey;
    if (this.publicUrl) {
      const base = `${this.publicUrl.replace(/\/$/, '')}/`;
      if (!urlOrKey.startsWith(base)) return null;
      key = urlOrKey.slice(base.length);
    }
    return StorageService.KEY_RE.test(key) ? key : null;
  }

  isManagedUrl(urlOrKey: string): boolean {
    return this.resolveManagedKey(urlOrKey) !== null;
  }

  async deleteFile(urlOrKey: string): Promise<void> {
    if (this.disabled) return;

    const key = this.resolveManagedKey(urlOrKey);
    if (!key) {
      this.logger.warn(`Delete rejected (not a managed file): ${urlOrKey}`);
      return;
    }

    try {
      await this.client.removeObject(this.bucket, key);
      this.logger.log(`Deleted: ${key}`);
    } catch (err) {
      this.logger.error(`Delete failed (${key}): ${(err as Error).message}`);
    }
  }
}