import { Injectable, Logger, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Shelf, ShelfDocument } from './schemas/shelf.schema.js';
import { CreateShelfDto } from './dto/create-shelf.dto.js';
import { UpdateShelfDto } from './dto/update-shelf.dto.js';
import { Building, BuildingDocument } from '../buildings/schemas/building.schema.js';
import { PaginationService } from '../../pagination/pagination.service.js';
import { slugify } from '../../utils/string.util.js';

const MAX_SEARCH_LENGTH = 100;
function sanitizeSearch(input: string): string {
    return input
        .slice(0, MAX_SEARCH_LENGTH)
        .replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

@Injectable()
export class ShelvesService {
    private readonly logger = new Logger(ShelvesService.name);

    constructor(
        @InjectModel(Shelf.name)
        private readonly shelfModel: Model<ShelfDocument>,
        @InjectModel(Building.name)
        private readonly buildingModel: Model<BuildingDocument>,
        private readonly paginationService: PaginationService,
    ) { }

    private async ensureUniqueSlug(
        base: string,
        excludeId?: string,
    ): Promise<string> {
        const root = slugify(base) || 'shelf';
        let slug = root;
        let counter = 1;
        while (true) {
            const query: any = { slug };
            if (excludeId) query._id = { $ne: new Types.ObjectId(excludeId) };
            const existing = await this.shelfModel.findOne(query).lean();
            if (!existing) return slug;
            slug = `${root}-${counter++}`;
        }
    }

    /** Shape ligero para listados (home, "todos los Shelfos"). */
    private toPublic(doc: any) {
        return {
            slug: doc.slug,
            name: doc.name,
            isActive: doc.isActive
        };
    }

    /** Shape completo para la página de detalle de un Shelfo. */
    private toPublicDetail(doc: any) {
        // populate('buildingId') → doc.buildingId es doc o null (si fue borrado)
        const b = doc.buildingId && typeof doc.buildingId === 'object'
            ? {
                slug: doc.buildingId.slug,
                type: doc.buildingId.type,
                name: doc.buildingId.name,
                location: doc.buildingId.location,
            }
            : null;
        return {
            ...this.toPublic(doc),
            description: doc.description,
            building: b,
        };
    }

    private isManagedUrl(url?: string): url is string {
        if (!url) return false;
        const publicUrl = process.env.MINIO_PUBLIC_URL || '';
        return publicUrl.length > 0 && url.startsWith(publicUrl);
    }

    // ==================== ADMIN ====================

    async create(dto: CreateShelfDto) {
        // validar building existe
        const building = await this.buildingModel.findById(dto.buildingId).lean();
        if (!building) {
            throw new NotFoundException('Building not found');
        }

        const created = await this.shelfModel.create({
            buildingId: new Types.ObjectId(dto.buildingId),
            name: dto.name.trim(),
        });

        // Re-query con populate para devolver shape consistente con findOne.
        const doc = await this.shelfModel
            .findById(created._id)
            .populate('buildingId')
            .lean();

        return this.toPublicDetail(doc);
    }

    async findAll(
        page = 1,
        limit = 100,
        search?: string,
        buildingName?: string,
    ) {
        const filter: any = {};

        if (search) {
            filter.name = { $regex: search, $options: 'i' };
        }

        // Resolver buildingName → buildingId (una sola query)
        if (buildingName) {
            const building = await this.buildingModel
                .findOne({ name: buildingName.trim() })
                .select('_id')
                .lean();

            if (!building) {
                // Building inexistente → resultado vacío, no error.
                // Filtrar por un nombre que no existe debe devolver [], no 404.
                return this.paginationService.paginate(
                    this.shelfModel.find({ _id: null }), // query imposible, 0 resultados
                    this.shelfModel.countDocuments({ _id: null }),
                    page,
                    limit,
                );
            }

            filter.buildingId = building._id;
        }

        const query = this.shelfModel
            .find(filter)
            .populate('buildingId', 'name location')
            .sort({ name: 1 });      // ← ver nota abajo

        const countQuery = this.shelfModel.countDocuments(filter);

        return this.paginationService.paginate<ShelfDocument>(query, countQuery, page, limit);
    }

    async findOne(id: string): Promise<ShelfDocument> {
        if (!Types.ObjectId.isValid(id)) {
            throw new NotFoundException('Shelf not found');
        }
        const doc = await this.shelfModel
            .findById(id)
        if (!doc) throw new NotFoundException('Shelf not found');
        return doc;
    }

    async update(id: string, dto: UpdateShelfDto) {
        if (!Types.ObjectId.isValid(id)) {
            throw new NotFoundException('Shelf not found');
        }

        const update: Record<string, any> = {};
        if (dto.name !== undefined) update.name = dto.name.trim();

        const updated = await this.shelfModel
            .findByIdAndUpdate(id, { $set: update }, { new: true })
            .populate('buildingId')
            .lean();

        if (!updated) throw new NotFoundException('Shelf not found');
        return this.toPublicDetail(updated);
    }

    async remove(id: string): Promise<void> {
        const doc = await this.shelfModel.findByIdAndDelete(id);
        if (!doc) throw new NotFoundException('Shelf not found');
        this.logger.log(`Shelf deleted: ${doc.slug}`);
    }

    // ==================== PUBLIC ====================

    async findAllPublic(buildingId?: string, search?: string) {
        const filter: any = { isActive: true };
        if (search) {
            const safe = sanitizeSearch(search);
            filter.$or = [
                { name: { $regex: safe, $options: 'i' } },
                { description: { $regex: safe, $options: 'i' } },
            ];
        }
        if (buildingId) filter.buildingId = buildingId;
        const docs = await this.shelfModel.find(filter).sort({ name: 1 }).lean();
        return docs.map((d) => this.toPublic(d));
    }

    async findOnePublic(slug: string) {
        const doc = await this.shelfModel
            .findOne({ slug, isActive: true })
            .populate('buildingId')
            .lean();
        if (!doc) throw new NotFoundException('Shelf not found');
        return this.toPublicDetail(doc);
    }
}