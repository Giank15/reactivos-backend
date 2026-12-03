import { Injectable, Logger, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Building, BuildingDocument } from './schemas/building.schema.js';
import { CreateBuildingDto } from './dto/create-building.dto.js';
import { UpdateBuildingDto } from './dto/update-building.dto.js';
import { Manager, ManagerDocument } from '../managers/schemas/manager.schema.js';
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
export class BuildingsService {
    private readonly logger = new Logger(BuildingsService.name);

    constructor(
        @InjectModel(Building.name)
        private readonly buildingModel: Model<BuildingDocument>,
        @InjectModel(Manager.name)
        private readonly managerModel: Model<ManagerDocument>,
        private readonly paginationService: PaginationService,
        private readonly storageService: StorageService,
    ) { }

    private async ensureUniqueSlug(
        base: string,
        excludeId?: string,
    ): Promise<string> {
        const root = slugify(base) || 'building';
        let slug = root;
        let counter = 1;
        while (true) {
            const query: any = { slug };
            if (excludeId) query._id = { $ne: new Types.ObjectId(excludeId) };
            const existing = await this.buildingModel.findOne(query).lean();
            if (!existing) return slug;
            slug = `${root}-${counter++}`;
        }
    }

    /** Shape ligero para listados (home, "todos los Buildingos"). */
    private toPublic(doc: any) {
        return {
            slug: doc.slug,
            type: doc.type,
            name: doc.name,
            location: doc.location,
            shortDescription: doc.shortDescription,
            isActive: doc.isActive
        };
    }

    /** Shape completo para la página de detalle de un Building. */
    private toPublicDetail(doc: any) {
        return {
            ...this.toPublic(doc),
            description: doc.description,
            managers: (doc.managers ?? [])
                // Filtro defensivo: si un encargado fue borrado, su populate
                // devuelve null — la excluimos en vez de romper el detalle del Building.
                .filter((o: any) => o.managerId)
                .map((o: any) => ({
                    role: o.role,
                    manager: {
                        slug: o.managerId.slug,
                        name: o.managerId.name,
                        whatsappNumber: o.managerId.whatsappNumber ?? '',
                        contactEmail: o.managerId.contactEmail ?? [],
                    },
                })),
            equipments: doc.equipments ?? [],
            supplies: doc.supplies ?? [],
        };
    }

    private isManagedUrl(url?: string): url is string {
        if (!url) return false;
        const publicUrl = process.env.SILO_PUBLIC_URL || '';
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
            if (this.storageService.isManagedUrl(url)) {
                await this.storageService.deleteFile(url);
            }
        }
    }

    private async validateBuildingManagers(
        managers: Array<{ managerId: string | Types.ObjectId; }>,
    ): Promise<void> {
        if (!managers?.length) return;

        const managerIds = [...new Set(managers.map(b => b.managerId.toString()))];
        const managerDocs = await this.managerModel
            .find({ _id: { $in: managerIds.map(id => new Types.ObjectId(id)) } })
            .lean();
        const byId = new Map(managerDocs.map(b => [b._id.toString(), b]));

        for (const entry of managers) {
            const bId = entry.managerId.toString();
            if (!byId.has(bId)) {
                throw new NotFoundException(`Manager ${bId} not found`);
            }
        }
    }

    // ==================== ADMIN ====================

    async create(dto: CreateBuildingDto): Promise<BuildingDocument> {
        if (dto.managers?.length) {
            await this.validateBuildingManagers(dto.managers);
        }
        const slug = await this.ensureUniqueSlug(dto.slug || dto.name);
        const created = await this.buildingModel.create({ ...dto, slug });
        this.logger.log(`Building created: ${created.slug}`);
        return created;
    }

    async findAll(page = 1, limit = 100, search?: string, type?: string) {
        const filter: any = {};
        if (search) {
            filter.name = { $regex: search, $options: 'i' };
        }
        if (type) filter.type = type;
        const query = this.buildingModel
            .find(filter)
            .sort({ name: 1 });
        const countQuery = this.buildingModel.countDocuments(filter);
        return this.paginationService.paginate<BuildingDocument>(
            query,
            countQuery,
            page,
            limit,
        );
    }

    async findOne(id: string): Promise<BuildingDocument> {
        if (!Types.ObjectId.isValid(id)) {
            throw new NotFoundException('Building not found');
        }
        const doc = await this.buildingModel
            .findById(id)
            .populate('managers.managerId');
        if (!doc) throw new NotFoundException('Building not found');
        return doc;
    }

    async update(id: string, dto: UpdateBuildingDto): Promise<BuildingDocument> {
        if (dto.managers !== undefined && dto.managers.length > 0) {
            await this.validateBuildingManagers(dto.managers);
        }
        const current = await this.findOne(id);

        const payload: any = { ...dto };
        if (dto.slug) payload.slug = await this.ensureUniqueSlug(dto.slug, id);

        const doc = await this.buildingModel.findByIdAndUpdate(
            id,
            { $set: payload },
            { new: true, runValidators: true },
        );
        if (!doc) throw new NotFoundException('Building not found');

        // Solo tras confirmar el update se borran los archivos que ya no se referencian.
        if (dto.equipments !== undefined) {
            await this.cleanupArrayFiles(current.equipments, dto.equipments, e => [e.refImage, e.technicalSpec]);
        }
        if (dto.supplies !== undefined) {
            await this.cleanupArrayFiles(current.supplies, dto.supplies, s => [s.refImage]);
        }
        return doc;
    }

    async remove(id: string): Promise<void> {
        const doc = await this.buildingModel.findByIdAndDelete(id);
        if (!doc) throw new NotFoundException('Building not found');
        await this.cleanupArrayFiles(doc.equipments, [], e => [e.refImage, e.technicalSpec]);
        await this.cleanupArrayFiles(doc.supplies, [], s => [s.refImage]);
        this.logger.log(`Building deleted: ${doc.slug}`);
    }

    // ==================== PUBLIC ====================

    async findAllPublic(type?: string, search?: string) {
        const filter: any = { isActive: true };
        if (type) filter.type = type;
        if (search) {
            const safe = sanitizeSearch(search);
            filter.$or = [
                { name: { $regex: safe, $options: 'i' } },
                { shortDescription: { $regex: safe, $options: 'i' } },
            ];
        }
        const docs = await this.buildingModel.find(filter).sort({ name: 1 }).lean();
        return docs.map((d) => this.toPublic(d));
    }

    async findOnePublic(slug: string) {
        const doc = await this.buildingModel
            .findOne({ slug, isActive: true })
            .populate('managers.managerId')
            .lean();
        if (!doc) throw new NotFoundException('Building not found');
        return this.toPublicDetail(doc);
    }
}