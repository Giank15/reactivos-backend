import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { PaginationService } from '../../pagination/pagination.service.js';
import { slugify } from '../../utils/string.util.js';
import { CreateGalleryLabelDto } from './dto/create-gallery-label.dto.js';
import { UpdateGalleryLabelDto } from './dto/update-gallery-label.dto.js';
import {
  GalleryLabel,
  GalleryLabelDocument,
} from './schemas/gallery-label.schema.js';
import { Gallery, GalleryDocument } from '../gallery/schemas/gallery.schema.js';

@Injectable()
export class GalleryLabelsService {
  private readonly logger = new Logger(GalleryLabelsService.name);

  constructor(
    @InjectModel(GalleryLabel.name)
    private readonly labelModel: Model<GalleryLabelDocument>,
    @InjectModel(Gallery.name)
    private readonly galleryModel: Model<GalleryDocument>,
    private readonly paginationService: PaginationService,
  ) { }

  private async ensureUniqueSlug(
    base: string,
    excludeId?: string,
  ): Promise<string> {
    const root = slugify(base) || 'label';
    let slug = root;
    let counter = 1;
    while (true) {
      const query: any = { slug };
      if (excludeId) query._id = { $ne: new Types.ObjectId(excludeId) };
      const existing = await this.labelModel.findOne(query).lean();
      if (!existing) return slug;
      slug = `${root}-${counter++}`;
    }
  }

  private toPublic(doc: any) {
    return {
      id: doc.slug,
      slug: doc.slug,
      name: doc.name,
      description: doc.description,
      color: doc.color,
      order: doc.order ?? 0,
    };
  }

  async ensureLabelExists(label: string): Promise<void> {
    const doc = await this.labelModel.findOne({ slug: label }).lean();
    if (!doc) {
      throw new NotFoundException(`Gallery label not found: ${label}`);
    }
  }

  async create(dto: CreateGalleryLabelDto): Promise<GalleryLabelDocument> {
    const slug = await this.ensureUniqueSlug(dto.slug || dto.name);
    const created = await this.labelModel.create({
      ...dto,
      slug,
      color: dto.color || '#3b7ddd',
      order: dto.order ?? 0,
    });
    this.logger.log(`Gallery label created: ${created.slug}`);
    return created;
  }

  async findAll(page = 1, limit = 50, search?: string) {
    const filter: any = {};
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { slug: { $regex: search, $options: 'i' } },
      ];
    }
    const query = this.labelModel.find(filter).sort({ order: 1, name: 1 });
    const countQuery = this.labelModel.countDocuments(filter);
    return this.paginationService.paginate<GalleryLabelDocument>(
      query,
      countQuery,
      page,
      limit,
    );
  }

  async findOne(id: string): Promise<GalleryLabelDocument> {
    if (!Types.ObjectId.isValid(id)) {
      throw new NotFoundException('Gallery label not found');
    }
    const doc = await this.labelModel.findById(id);
    if (!doc) throw new NotFoundException('Gallery label not found');
    return doc;
  }

  async update(
    id: string,
    dto: UpdateGalleryLabelDto,
  ): Promise<GalleryLabelDocument> {
    await this.findOne(id);
    const payload: any = {};
    if (dto.name !== undefined) payload.name = dto.name;
    if (dto.description !== undefined) payload.description = dto.description;
    if (dto.color !== undefined) payload.color = dto.color;
    if (dto.order !== undefined) payload.order = dto.order;
    if (dto.slug) payload.slug = await this.ensureUniqueSlug(dto.slug, id);
    const doc = await this.labelModel.findByIdAndUpdate(
      id,
      { $set: payload },
      { new: true, runValidators: true },
    );
    if (!doc) throw new NotFoundException('Gallery label not found');
    return doc;
  }

  async remove(id: string): Promise<void> {
    const doc = await this.findOne(id);
    const inUse = await this.galleryModel.countDocuments({ label: doc.slug });
    if (inUse > 0) {
      throw new BadRequestException(
        `No se puede eliminar la etiqueta porque está en uso por ${inUse} imagen(es)`,
      );
    }
    await this.labelModel.findByIdAndDelete(id);
    this.logger.log(`Gallery label deleted: ${doc.slug}`);
  }

  async findAllPublic() {
    const docs = await this.labelModel.find().sort({ order: 1, name: 1 }).lean();
    return docs.map((d) => this.toPublic(d));
  }

  async findOnePublic(slug: string) {
    const doc = await this.labelModel.findOne({ slug }).lean();
    if (!doc) throw new NotFoundException('Gallery label not found');
    return this.toPublic(doc);
  }
}
