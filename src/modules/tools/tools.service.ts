import { Injectable, Logger, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Tool, ToolDocument } from './schemas/tool.schema.js';
import { CreateToolDto } from './dto/create-tool.dto.js';
import { UpdateToolDto } from './dto/update-tool.dto.js';
import { PaginationService } from '../../pagination/pagination.service.js';
import { slugify } from '../../utils/string.util.js';
import { StorageService } from '../../storage/storage.service.js';

const MAX_SEARCH_LENGTH = 100;
function sanitizeSearch(input: string): string {
    return input
        .slice(0, MAX_SEARCH_LENGTH)
        .replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

@Injectable()
export class ToolsService {
    private readonly logger = new Logger(ToolsService.name);

    constructor(
        @InjectModel(Tool.name)
        private readonly toolModel: Model<ToolDocument>,
        private readonly paginationService: PaginationService,
        private readonly storageService: StorageService,
    ) { }

    private async ensureUniqueSlug(
        base: string,
        excludeId?: string,
    ): Promise<string> {
        const root = slugify(base) || 'Tool';
        let slug = root;
        let counter = 1;
        while (true) {
            const query: any = { slug };
            if (excludeId) query._id = { $ne: new Types.ObjectId(excludeId) };
            const existing = await this.toolModel.findOne(query).lean();
            if (!existing) return slug;
            slug = `${root}-${counter++}`;
        }
    }

    /** Shape ligero para listados (home, "todos los Tools"). */
    private toPublic(doc: any) {
        return {
            slug: doc.slug,
            name: doc.name,
            function: doc.function,
            material: doc.material,
            modelName: doc.model,
            capacitance: doc.capacitance,
            shortDescription: doc.shortDescription,
            refImage: doc.refImage,
            isCertified: doc.isCertified,
            isActive: doc.isActive
        };
    }

    /** Shape completo para la página de detalle de un Tool. */
    private toPublicDetail(doc: any) {
        return {
            ...this.toPublic(doc),
            totalAmount: doc.totalAmount,
            description: doc.description,
            technicalSpec: doc.technicalSpec,
            certificateImage: doc.certificateImage,
            store: doc.store ?? [],
            labs: (doc.labs ?? [])
                // Filtro defensivo: si un laboratorio fue borrado, su populate
                // devuelve null — la excluimos en vez de romper el detalle del Tool.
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

    private extractImageUrls(
        items: Array<Record<string, any>> = [],
        imageFields: string[] = ['image'],
    ): string[] {
        const urls: string[] = [];
        for (const item of items) {
            for (const field of imageFields) {
                const url = item[field];
                if (this.isManagedUrl(url)) urls.push(url);
            }
        }
        return urls;
    }

    // ==================== ADMIN ====================

    async create(dto: CreateToolDto): Promise<ToolDocument> {
        const slug = await this.ensureUniqueSlug(dto.slug || dto.name);
        const created = await this.toolModel.create({ ...dto, slug });
        this.logger.log(`Tool created: ${created.slug}`);
        return created;
    }

    async findAll(page = 1, limit = 100, search?: string, type?: string, material?: string) {
        const filter: any = {};
        if (search) {
            filter.name = { $regex: search, $options: 'i' };
        }
        if (type) filter.type = type;
        if (material) filter.material = material;
        const query = this.toolModel
            .find(filter)
            .sort({ date: 1 });
        const countQuery = this.toolModel.countDocuments(filter);
        return this.paginationService.paginate<ToolDocument>(
            query,
            countQuery,
            page,
            limit,
        );
    }

    async findOne(id: string): Promise<ToolDocument> {
        if (!Types.ObjectId.isValid(id)) {
            throw new NotFoundException('Tool not found');
        }
        const doc = await this.toolModel
            .findById(id)
        if (!doc) throw new NotFoundException('Tool not found');
        return doc;
    }

    async update(id: string, dto: UpdateToolDto): Promise<ToolDocument> {
        const current = await this.findOne(id);
        if (dto.refImage !== undefined) {
            if (current.refImage && current.refImage !== (dto.refImage ?? current.refImage) && this.isManagedUrl(current.refImage)) {
                await this.storageService.deleteFile(current.refImage);
            }
        }
        if (dto.certificateImage !== undefined) {
            if (current.certificateImage && current.certificateImage !== (dto.certificateImage ?? current.certificateImage) && this.isManagedUrl(current.certificateImage)) {
                await this.storageService.deleteFile(current.certificateImage);
            }
        }
        if (dto.technicalSpec !== undefined) {
            if (current.technicalSpec && current.technicalSpec !== (dto.technicalSpec ?? current.technicalSpec) && this.isManagedUrl(current.technicalSpec)) {
                await this.storageService.deleteFile(current.technicalSpec);
            }
        }
        const payload: any = { ...dto };
        if (dto.slug) payload.slug = await this.ensureUniqueSlug(dto.slug, id);
        const doc = await this.toolModel.findByIdAndUpdate(
            id,
            { $set: payload },
            { new: true, runValidators: true },
        );
        if (!doc) throw new NotFoundException('Tool not found');
        return doc;
    }

    async remove(id: string): Promise<void> {
        const doc = await this.toolModel.findByIdAndDelete(id);
        if (!doc) throw new NotFoundException('Tool not found');
        if (this.isManagedUrl(doc.refImage)) await this.storageService.deleteFile(doc.refImage);
        if (this.isManagedUrl(doc.certificateImage)) await this.storageService.deleteFile(doc.certificateImage);
        if (this.isManagedUrl(doc.technicalSpec)) await this.storageService.deleteFile(doc.technicalSpec);
        this.logger.log(`Tool deleted: ${doc.slug}`);
    }

    // ==================== PUBLIC ====================

    async findAllPublic(search?: string, type?: string, material?: string) {
        const filter: any = { isActive: true };
        if (search) {
            const safe = sanitizeSearch(search);
            filter.$or = [
                { name: { $regex: safe, $options: 'i' } },
                { shortDescription: { $regex: safe, $options: 'i' } },
            ];
        }
        if (type) filter.type = type;
        if (material) filter.material = material;
        const docs = await this.toolModel.find(filter).sort({ date: 1 }).lean();
        return docs.map((d) => this.toPublic(d));
    }

    async findOnePublic(slug: string) {
        const doc = await this.toolModel
            .findOne({ slug, isActive: true })
            .lean();
        if (!doc) throw new NotFoundException('Tool not found');
        return this.toPublicDetail(doc);
    }
}