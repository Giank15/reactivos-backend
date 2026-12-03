import { Injectable, Logger, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Tool, ToolDocument } from './schemas/tool.schema.js';
import { CreateToolDto } from './dto/create-tool.dto.js';
import { UpdateToolDto } from './dto/update-tool.dto.js';
import { Building, BuildingDocument } from '../buildings/schemas/building.schema.js';
import { Shelf, ShelfDocument } from '../shelves/schemas/shelf.schema.js';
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

    private async deleteManaged(url?: string | null): Promise<void> {
        if (url && this.storageService.isManagedUrl(url)) {
            await this.storageService.deleteFile(url);
        }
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

    async create(dto: CreateToolDto): Promise<ToolDocument> {
        if (dto.buildings?.length) {
            await this.validateReagentBuildings(dto.buildings);
        }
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
            .sort({ name: 1 });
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
            .populate('buildings.buildingId')
            .populate('buildings.shelfIds');
        if (!doc) throw new NotFoundException('Tool not found');
        return doc;
    }

    async update(id: string, dto: UpdateToolDto): Promise<ToolDocument> {
        if (dto.buildings !== undefined && dto.buildings.length > 0) {
            await this.validateReagentBuildings(dto.buildings);
        }
        const current = await this.findOne(id);
        const payload: any = { ...dto };
        if (dto.slug) payload.slug = await this.ensureUniqueSlug(dto.slug, id);
        const doc = await this.toolModel.findByIdAndUpdate(
            id,
            { $set: payload },
            { new: true, runValidators: true },
        );
        if (!doc) throw new NotFoundException('Tool not found');
        if (dto.refImage !== undefined && current.refImage !== dto.refImage) {
            await this.deleteManaged(current.refImage);
        }
        if (dto.certificateImage !== undefined && current.certificateImage !== dto.certificateImage) {
            await this.deleteManaged(current.certificateImage);
        }
        if (dto.technicalSpec !== undefined && current.technicalSpec !== dto.technicalSpec) {
            await this.deleteManaged(current.technicalSpec);
        }
        return doc;
    }

    async remove(id: string): Promise<void> {
        const doc = await this.toolModel.findByIdAndDelete(id);
        if (!doc) throw new NotFoundException('Tool not found');
        await this.deleteManaged(doc.refImage);
        await this.deleteManaged(doc.certificateImage);
        await this.deleteManaged(doc.technicalSpec);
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
        const docs = await this.toolModel.find(filter).sort({ name: 1 }).lean();
        return docs.map((d) => this.toPublic(d));
    }

    async findOnePublic(slug: string) {
        const doc = await this.toolModel
            .findOne({ slug, isActive: true })
            .populate('buildings.buildingId')
            .populate('buildings.shelfIds')
            .lean();
        if (!doc) throw new NotFoundException('Tool not found');
        return this.toPublicDetail(doc);
    }
}