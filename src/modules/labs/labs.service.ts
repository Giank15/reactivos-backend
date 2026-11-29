import { Injectable, Logger, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Lab, LabDocument } from './schemas/lab.schema.js';
import { CreateLabDto } from './dto/create-lab.dto.js';
import { UpdateLabDto } from './dto/update-lab.dto.js';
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
export class LabsService {
    private readonly logger = new Logger(LabsService.name);

    constructor(
        @InjectModel(Lab.name)
        private readonly labModel: Model<LabDocument>,
        private readonly paginationService: PaginationService,
        private readonly storageService: StorageService,
    ) { }

    private async ensureUniqueSlug(
        base: string,
        excludeId?: string,
    ): Promise<string> {
        const root = slugify(base) || 'Lab';
        let slug = root;
        let counter = 1;
        while (true) {
            const query: any = { slug };
            if (excludeId) query._id = { $ne: new Types.ObjectId(excludeId) };
            const existing = await this.labModel.findOne(query).lean();
            if (!existing) return slug;
            slug = `${root}-${counter++}`;
        }
    }

    /** Shape ligero para listados (home, "todos los Labos"). */
    private toPublic(doc: any) {
        return {
            slug: doc.slug,
            name: doc.name,
            location: doc.location,
            shortDescription: doc.shortDescription,
            shelves: doc.shelves ?? [],
            isActive: doc.isActive
        };
    }

    /** Shape completo para la página de detalle de un Lab. */
    private toPublicDetail(doc: any) {
        return {
            ...this.toPublic(doc),
            description: doc.description,
            managers: (doc.managers ?? [])
                // Filtro defensivo: si un encargado fue borrado, su populate
                // devuelve null — la excluimos en vez de romper el detalle del lab.
                .filter((o: any) => o.managerId)
                .map((o: any) => ({
                    role: o.role,
                    manager: {
                        slug: o.managerId.slug,
                        name: o.managerId.name,
                        whatsappNumber: o.managerId.whatsappNumber ?? '',
                    },
                })),
            equipments: doc.equipments ?? [],
            supplies: doc.supplies ?? [],
        };
    }

    private isManagedUrl(url?: string): url is string {
        if (!url) return false;
        const publicUrl = process.env.MINIO_PUBLIC_URL || '';
        return publicUrl.length > 0 && url.startsWith(publicUrl);
    }

    private async cleanupArrayFiles<T>(
        oldItems: T[] = [],
        newItems: T[] = [],
        extract: (item: T) => (string | undefined | null)[],
    ): Promise<void> {
        const collect = (items: T[]): Set<string> => {
            const acc = new Set<string>();
            for (const item of items) {
                for (const value of extract(item)) {
                    if (typeof value === 'string' && value.length > 0) {
                        acc.add(value);
                    }
                }
            }
            return acc;
        };

        const oldFiles = collect(oldItems);
        const newFiles = collect(newItems);
        const removed = [...oldFiles].filter(url => !newFiles.has(url));

        for (const url of removed) {
            if (this.isManagedUrl(url)) await this.storageService.deleteFile(url);
        }
    }

    // ==================== ADMIN ====================

    async create(dto: CreateLabDto): Promise<LabDocument> {
        const slug = await this.ensureUniqueSlug(dto.slug || dto.name);
        const created = await this.labModel.create({ ...dto, slug });
        this.logger.log(`Lab created: ${created.slug}`);
        return created;
    }

    async findAll(page = 1, limit = 100, search?: string) {
        const filter: any = {};
        if (search) {
            filter.name = { $regex: search, $options: 'i' };
        }
        const query = this.labModel
            .find(filter)
            .sort({ date: 1 });
        const countQuery = this.labModel.countDocuments(filter);
        return this.paginationService.paginate<LabDocument>(
            query,
            countQuery,
            page,
            limit,
        );
    }

    async findOne(id: string): Promise<LabDocument> {
        if (!Types.ObjectId.isValid(id)) {
            throw new NotFoundException('Lab not found');
        }
        const doc = await this.labModel
            .findById(id)
        if (!doc) throw new NotFoundException('Lab not found');
        return doc;
    }

    async update(id: string, dto: UpdateLabDto): Promise<LabDocument> {
        const current = await this.findOne(id);
        if (dto.equipments !== undefined) {
            await this.cleanupArrayFiles(
                current.equipments,
                dto.equipments,
                e => [e.refImage, e.technicalSpec],
            );
        }
        if (dto.supplies !== undefined) {
            await this.cleanupArrayFiles(
                current.supplies,
                dto.supplies,
                s => [s.refImage],
            );
        }
        const payload: any = { ...dto };
        if (dto.slug) payload.slug = await this.ensureUniqueSlug(dto.slug, id);
        const doc = await this.labModel.findByIdAndUpdate(
            id,
            { $set: payload },
            { new: true, runValidators: true },
        );
        if (!doc) throw new NotFoundException('Lab not found');
        return doc;
    }

    async remove(id: string): Promise<void> {
        const doc = await this.labModel.findByIdAndDelete(id);
        if (!doc) throw new NotFoundException('Lab not found');
        await this.cleanupArrayFiles(doc.equipments, [], e => [e.refImage, e.technicalSpec]);
        await this.cleanupArrayFiles(doc.supplies, [], s => [s.refImage]);
        this.logger.log(`Lab deleted: ${doc.slug}`);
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
                { services: { $regex: safe, $options: 'i' } },
            ];
        }
        const docs = await this.labModel.find(filter).sort({ date: 1 }).lean();
        return docs.map((d) => this.toPublic(d));
    }

    async findOnePublic(slug: string) {
        const doc = await this.labModel
            .findOne({ slug, isActive: true })
            .lean();
        if (!doc) throw new NotFoundException('Lab not found');
        return this.toPublicDetail(doc);
    }
}