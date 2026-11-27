import { Injectable, Logger, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Reagent, ReagentDocument } from './schemas/reagent.schema.js';
import { CreateReagentDto } from './dto/create-reagent.dto.js';
import { UpdateReagentDto } from './dto/update-reagent.dto.js';
import { PaginationService } from '../../pagination/pagination.service.js';
import { slugify } from '../../utils/string.util.js';
import { CLASSIFICATIONS_LIST } from './constants/reagents-classifications.constant.js';
import { StorageService } from '../../storage/storage.service.js';

const MAX_SEARCH_LENGTH = 100;
function sanitizeSearch(input: string): string {
    return input
        .slice(0, MAX_SEARCH_LENGTH)
        .replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

@Injectable()
export class ReagentsService {
    private readonly logger = new Logger(ReagentsService.name);

    constructor(
        @InjectModel(Reagent.name)
        private readonly reagentModel: Model<ReagentDocument>,
        private readonly paginationService: PaginationService,
        private readonly storageService: StorageService,
    ) { }

    private async ensureUniqueSlug(
        base: string,
        excludeId?: string,
    ): Promise<string> {
        const root = slugify(base) || 'Reagent';
        let slug = root;
        let counter = 1;
        while (true) {
            const query: any = { slug };
            if (excludeId) query._id = { $ne: new Types.ObjectId(excludeId) };
            const existing = await this.reagentModel.findOne(query).lean();
            if (!existing) return slug;
            slug = `${root}-${counter++}`;
        }
    }

    /** Shape ligero para listados (home, "todos los Reagentos"). */
    private toPublic(doc: any) {
        return {
            slug: doc.slug,
            name: doc.name,
            classification: doc.classification,
            formula: doc.formula,
            shortDescription: doc.shortDescription,
            refImage: doc.refImage,
            isActive: doc.isActive
        };
    }

    /** Shape completo para la página de detalle de un Reagent. */
    private toPublicDetail(doc: any) {
        return {
            ...this.toPublic(doc),
            code: doc.code,
            amount: doc.amount,
            description: doc.description,
            technicalSpec: doc.technicalSpec,
            labs: (doc.labs ?? [])
                // Filtro defensivo: si un laboratorio fue borrado, su populate
                // devuelve null — la excluimos en vez de romper el detalle del Reagent.
                .filter((o: any) => o.labId)
                .map((o: any) => ({
                    lab: {
                        slug: o.labId.slug,
                        name: o.labId.name,
                        location: o.labId.location,
                        shelves: o.labId.shelves ?? [],
                    },
                })),
        };
    }

    private isManagedUrl(url?: string): url is string {
        if (!url) return false;
        const publicUrl = process.env.MINIO_PUBLIC_URL || '';
        return publicUrl.length > 0 && url.startsWith(publicUrl);
    }

    private async cleanupImages(
        oldImage: string | undefined,
        newImage: string | undefined,
        oldGallery: string[] = [],
        newGallery: string[] = [],
    ): Promise<void> {
        // Imagen principal: solo borra si cambió
        if (oldImage && oldImage !== newImage && this.isManagedUrl(oldImage)) {
            await this.storageService.deleteFile(oldImage);
        }
        // Gallery: borra las que estaban antes y ya no están en la nueva lista
        const removed = oldGallery.filter((url) => !newGallery.includes(url));
        for (const url of removed) {
            if (this.isManagedUrl(url)) await this.storageService.deleteFile(url);
        }
    }

    // ==================== ADMIN ====================

    async create(dto: CreateReagentDto): Promise<ReagentDocument> {
        const slug = await this.ensureUniqueSlug(dto.slug || dto.name);
        const created = await this.reagentModel.create({ ...dto, slug });
        this.logger.log(`Reagent created: ${created.slug}`);
        return created;
    }

    async findAll(page = 1, limit = 100, search?: string, classification?: string) {
        const filter: any = {};
        if (search) {
            filter.name = { $regex: search, $options: 'i' };
        }
        if (classification) filter.classification = classification;
        const query = this.reagentModel
            .find(filter)
            .sort({ date: 1 });
        const countQuery = this.reagentModel.countDocuments(filter);
        return this.paginationService.paginate<ReagentDocument>(
            query,
            countQuery,
            page,
            limit,
        );
    }

    async findOne(id: string): Promise<ReagentDocument> {
        if (!Types.ObjectId.isValid(id)) {
            throw new NotFoundException('Reagent not found');
        }
        const doc = await this.reagentModel
            .findById(id)
        if (!doc) throw new NotFoundException('Reagent not found');
        return doc;
    }

    async update(id: string, dto: UpdateReagentDto): Promise<ReagentDocument> {
        const current = await this.findOne(id);

        if (dto.refImage !== undefined) {
            if (current.refImage && current.refImage !== (dto.refImage ?? current.refImage) && this.isManagedUrl(current.refImage)) {
                await this.storageService.deleteFile(current.refImage);
            }
        }
        const payload: any = { ...dto };
        if (dto.slug) payload.slug = await this.ensureUniqueSlug(dto.slug, id);
        const doc = await this.reagentModel.findByIdAndUpdate(
            id,
            { $set: payload },
            { new: true, runValidators: true },
        );
        if (!doc) throw new NotFoundException('Reagent not found');
        return doc;
    }

    async remove(id: string): Promise<void> {
        const doc = await this.reagentModel.findByIdAndDelete(id);
        if (!doc) throw new NotFoundException('Reagent not found');
        if (this.isManagedUrl(doc.refImage)) await this.storageService.deleteFile(doc.refImage);
        this.logger.log(`Reagent deleted: ${doc.slug}`);
    }

    // ==================== PUBLIC ====================

    async findAllPublic(type?: string, featured?: boolean, search?: string) {
        const filter: any = { isActive: true };
        if (type && type !== 'todos') filter.type = type;
        if (featured !== undefined) filter.featured = featured;
        if (search) {
            const safe = sanitizeSearch(search);
            filter.$or = [
                { title: { $regex: safe, $options: 'i' } },
                { shortDescription: { $regex: safe, $options: 'i' } },
            ];
        }
        const docs = await this.reagentModel.find(filter).sort({ date: 1 }).lean();
        return docs.map((d) => this.toPublic(d));
    }

    async findOnePublic(slug: string) {
        const doc = await this.reagentModel
            .findOne({ slug, isActive: true })
            .lean();
        if (!doc) throw new NotFoundException('Reagent not found');
        return this.toPublicDetail(doc);
    }
}