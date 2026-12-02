import { Injectable, Logger, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Reagent, ReagentDocument } from './schemas/reagent.schema.js';
import { CreateReagentDto } from './dto/create-reagent.dto.js';
import { UpdateReagentDto } from './dto/update-reagent.dto.js';
import { Building, BuildingDocument } from '../buildings/schemas/building.schema.js';
import { Shelf, ShelfDocument } from '../shelves/schemas/shelf.schema.js';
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
        @InjectModel(Shelf.name)
        private readonly shelfModel: Model<ShelfDocument>,
        @InjectModel(Building.name)
        private readonly buildingModel: Model<BuildingDocument>,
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
            totalAmount: doc.totalAmount,
            description: doc.description,
            technicalSpec: doc.technicalSpec,
            buildings: (doc.buildings ?? [])
                // Filtro defensivo: si un building fue borrado, su populate
                // devuelve null — la excluimos en vez de romper el detalle.
                .filter((o: any) => o.buildingId)
                .map((o: any) => ({
                    building: {
                        slug: o.buildingId.slug,
                        type: o.buildingId.type,
                        name: o.buildingId.name,
                        location: o.buildingId.location,
                    },
                    amount: o.amount ?? 0,
                    // Nuevo: shelves resueltos. Filtro defensivo por si un shelf
                    // fue borrado entre el populate y la serialización (o si el
                    // cascade del delete falló). shelfIds vacío = reactivo en el
                    // building pero pendiente de ubicar.
                    shelves: (o.shelfIds ?? [])
                        .filter((s: any) => s)
                        .map((s: any) => ({
                            _id: s._id.toString(),
                            buildingId: s.buildingId,
                            name: s.name,
                        })),
                })),
        };
    }

    private isManagedUrl(url?: string): url is string {
        if (!url) return false;
        const publicUrl = process.env.MINIO_PUBLIC_URL || '';
        return publicUrl.length > 0 && url.startsWith(publicUrl);
    }

    private async validateReagentBuildings(
        buildings: Array<{ buildingId: string | Types.ObjectId; shelfIds?: (string | Types.ObjectId)[] }>,
    ): Promise<void> {
        if (!buildings?.length) return;

        const buildingIds = [...new Set(buildings.map(b => b.buildingId.toString()))];
        const buildingDocs = await this.buildingModel
            .find({ _id: { $in: buildingIds.map(id => new Types.ObjectId(id)) } })
            .lean();
        const byId = new Map(buildingDocs.map(b => [b._id.toString(), b]));

        const allShelfIds = [...new Set(
            buildings.flatMap(b => (b.shelfIds ?? []).map(s => s.toString())),
        )];
        const shelves = allShelfIds.length
            ? await this.shelfModel
                .find({ _id: { $in: allShelfIds.map(id => new Types.ObjectId(id)) } })
                .lean()
            : [];
        const shelvesById = new Map(shelves.map(s => [s._id.toString(), s]));

        for (const entry of buildings) {
            const bId = entry.buildingId.toString();
            if (!byId.has(bId)) {
                throw new NotFoundException(`Building ${bId} not found`);
            }
            for (const sId of (entry.shelfIds ?? []).map(s => s.toString())) {
                const shelf = shelvesById.get(sId);
                if (!shelf) {
                    throw new BadRequestException(`Shelf ${sId} not found`);
                }
                if (shelf.buildingId.toString() !== bId) {
                    throw new BadRequestException(
                        `Shelf ${sId} does not belong to building ${bId}`,
                    );
                }
            }
        }
    }

    // ==================== ADMIN ====================

    async create(dto: CreateReagentDto): Promise<ReagentDocument> {
        if (dto.buildings?.length) {
            await this.validateReagentBuildings(dto.buildings);
        }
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
            .sort({ name: -1 });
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
            .populate('buildings.buildingId')
            .populate('buildings.shelfIds');
        if (!doc) throw new NotFoundException('Reagent not found');
        return doc;
    }

    async update(id: string, dto: UpdateReagentDto): Promise<ReagentDocument> {
        if (dto.buildings !== undefined && dto.buildings.length > 0) {
            await this.validateReagentBuildings(dto.buildings);
        }
        const current = await this.findOne(id);
        if (dto.refImage !== undefined) {
            if (current.refImage && current.refImage !== (dto.refImage ?? current.refImage) && this.isManagedUrl(current.refImage)) {
                await this.storageService.deleteFile(current.refImage);
            }
        }
        if (dto.technicalSpec !== undefined) {
            if (current.technicalSpec && current.technicalSpec !== (dto.technicalSpec ?? current.technicalSpec) && this.isManagedUrl(current.technicalSpec)) {
                await this.storageService.deleteFile(current.technicalSpec);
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
        if (this.isManagedUrl(doc.technicalSpec)) await this.storageService.deleteFile(doc.technicalSpec);
        this.logger.log(`Reagent deleted: ${doc.slug}`);
    }

    // ==================== PUBLIC ====================

    getClassifications() {
        return CLASSIFICATIONS_LIST;
    }

    async findAllPublic(search?: string, classification?: string) {
        const filter: any = { isActive: true };
        if (search) {
            const safe = sanitizeSearch(search);
            filter.$or = [
                { name: { $regex: safe, $options: 'i' } },
                { shortDescription: { $regex: safe, $options: 'i' } },
            ];
        }
        if (classification) filter.classification = classification;
        const docs = await this.reagentModel.find(filter).sort({ name: 1 }).lean();
        return docs.map((d) => this.toPublic(d));
    }

    async findOnePublic(slug: string) {
        const doc = await this.reagentModel
            .findOne({ slug, isActive: true })
            .populate('buildings.buildingId')
            .populate('buildings.shelfIds')
            .lean();
        if (!doc) throw new NotFoundException('Reagent not found');
        return this.toPublicDetail(doc);
    }
}