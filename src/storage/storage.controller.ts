// src/storage/storage.controller.ts
import {
  Controller,
  Post,
  Delete,
  HttpCode,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  Query,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { StorageService } from './storage.service.js';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { Permissions } from '../common/decorators/permissions.decorator.js';

const MB = 1024 * 1024;
const MAX_SIZE_BY_KIND = {
  image: 5 * MB,
  document: 20 * MB,
  video: 100 * MB,
} as const;
const MAX_UPLOAD_SIZE = Math.max(...Object.values(MAX_SIZE_BY_KIND));

function kindOf(mime: string): keyof typeof MAX_SIZE_BY_KIND {
  if (mime.startsWith('video/')) return 'video';
  if (mime === 'application/pdf') return 'document';
  return 'image';
}
const ALLOWED = new Set([
  'application/pdf',
  'image/jpeg', 'image/png', 'image/webp', 'image/gif',
  'video/mp4', 'video/webm',
]);

@ApiTags('storage')
@ApiBearerAuth()
@Controller('storage')
@UseGuards(JwtAuthGuard, RolesGuard)
export class StorageController {
  constructor(private readonly storageService: StorageService) { }

  @Post('upload')
  @ApiOperation({ summary: 'Upload file to S3-compatible storage' })
  @Permissions({ resource: 'storage', action: 'create' })
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: MAX_UPLOAD_SIZE } }))
  async upload(
    @UploadedFile() file: Express.Multer.File,
    @Query('folder') folder = 'general',
  ) {
    if (!file) throw new BadRequestException('No se proporcionó ningún archivo');

    if (!ALLOWED.has(file.mimetype)) {
      throw new BadRequestException(
        `Tipo de archivo no permitido: ${file.mimetype}. Solo se aceptan PDF, JPEG, PNG, WEBP, MP4 o WEBM`,
      );
    }

    const maxSize = MAX_SIZE_BY_KIND[kindOf(file.mimetype)];
    if (file.size > maxSize) {
      throw new BadRequestException(
        `El archivo excede el límite de ${maxSize / MB}MB`,
      );
    }

    const url = await this.storageService.uploadFile(file, folder);
    return { url };
  }

  @Delete()
  @HttpCode(204)
  @ApiOperation({ summary: 'Delete a file previously uploaded to storage' })
  @Permissions({ resource: 'storage', action: 'create' })
  async remove(@Query('url') url: string): Promise<void> {
    if (!url || !this.storageService.isManagedUrl(url)) {
      throw new BadRequestException('URL de archivo no válida');
    }
    await this.storageService.deleteFile(url);
  }
}