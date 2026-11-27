import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Gallery, GalleryDocument } from './schemas/gallery.schema.js';
import { CreateGalleryDto } from './dto/create-gallery.dto.js';
import { UpdateGalleryDto } from './dto/update-gallery.dto.js';
import { PaginationService } from '../../pagination/pagination.service.js';
import { slugify } from '../../utils/string.util.js';
import { StorageService } from '../../storage/storage.service.js';
import { GalleryLabelsService } from '../gallery-labels/gallery-labels.service.js';

@Injectable()
export class GalleryService {
  private readonly logger = new Logger(GalleryService.name);

  constructor(
    @InjectModel(Gallery.name)
    private readonly galleryModel: Model<GalleryDocument>,
    private readonly paginationService: PaginationService,
    private readonly storageService: StorageService,
    private readonly galleryLabelsService: GalleryLabelsService,
  ) { }

  private async ensureUniqueSlug(
    base: string,
    excludeId?: string,
  ): Promise<string> {
    const root = slugify(base) || 'gallery';
    let slug = root;
    let counter = 1;
    while (true) {
      const query: any = { slug };
      if (excludeId) query._id = { $ne: new Types.ObjectId(excludeId) };
      const existing = await this.galleryModel.findOne(query).lean();
      if (!existing) return slug;
      slug = `${root}-${counter++}`;
    }
  }

  /** Public-facing shape — matches the frontend Gallery interface. */
  private toPublic(doc: any) {
    return {
      id: doc.slug,
      name: doc.name,
      description: doc.description,
      label: doc.label,
      image: doc.image
    };
  }

  private isManagedUrl(url?: string): url is string {
    if (!url) return false;
    const publicUrl = process.env.MINIO_PUBLIC_URL || '';
    return publicUrl.length > 0 && url.startsWith(publicUrl);
  }

  // ==================== ADMIN ====================

  async create(dto: CreateGalleryDto): Promise<GalleryDocument> {
    await this.galleryLabelsService.ensureLabelExists(dto.label);
    const slug = await this.ensureUniqueSlug(dto.slug || dto.name);
    const created = await this.galleryModel.create({ ...dto, slug });
    this.logger.log(`Gallery entry created: ${created.slug}`);
    return created;
  }

  async findAll(page = 1, limit = 100, search?: string, label?: string) {
    const filter: any = {};
    if (label) filter.label = label;
    if (search) {
      filter.name = { $regex: search, $options: 'i' };
    }
    const query = this.galleryModel.find(filter).sort({ name: 1 });
    const countQuery = this.galleryModel.countDocuments(filter);
    return this.paginationService.paginate<GalleryDocument>(
      query,
      countQuery,
      page,
      limit,
    );
  }

  async findOne(id: string): Promise<GalleryDocument> {
    if (!Types.ObjectId.isValid(id)) {
      throw new NotFoundException('Gallery entry not found');
    }
    const doc = await this.galleryModel.findById(id);
    if (!doc) throw new NotFoundException('Gallery entry not found');
    return doc;
  }

  async update(
    id: string,
    dto: UpdateGalleryDto,
  ): Promise<GalleryDocument> {
    const current = await this.findOne(id);
    if (dto.label !== undefined) {
      await this.galleryLabelsService.ensureLabelExists(dto.label);
    }
    if (dto.image && dto.image !== current.image && this.isManagedUrl(current.image)) {
      await this.storageService.deleteFile(current.image);
    }
    const payload: any = { ...dto };
    if (dto.slug) payload.slug = await this.ensureUniqueSlug(dto.slug, id);
    const doc = await this.galleryModel.findByIdAndUpdate(
      id,
      { $set: payload },
      { new: true, runValidators: true },
    );
    if (!doc) throw new NotFoundException('Gallery entry not found');
    return doc;
  }

  async remove(id: string): Promise<void> {
    const doc = await this.galleryModel.findByIdAndDelete(id);
    if (!doc) throw new NotFoundException('Gallery entry not found');
    if (this.isManagedUrl(doc.image)) await this.storageService.deleteFile(doc.image);
    this.logger.log(`Gallery entry deleted: ${doc.slug}`);
    // NOTA: no eliminamos referencias en Event.gallery[] automáticamente.
    // Ver comentario más abajo — es una decisión pendiente de confirmar.
  }

  // ==================== PUBLIC ====================

  async findAllPublic(label?: string) {
    const filter: any = {};
    if (label && label !== 'all') filter.label = label;
    const docs = await this.galleryModel
      .find(filter)
      .sort({ order: 1 })
      .lean();
    return docs.map((d) => this.toPublic(d));
  }

  async findOnePublic(slug: string) {
    const doc = await this.galleryModel
      .findOne({ slug })
      .lean();
    if (!doc) throw new NotFoundException('Gallery entry not found');
    return this.toPublic(doc);
  }
}
