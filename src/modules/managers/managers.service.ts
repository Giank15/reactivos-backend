import { ManagerLead, ManagerLeadDocument } from './schemas/manager-lead.schema.js';
import { CreateManagerLeadDto } from './dto/create-manager-lead.dto.js';
import { LeadsService } from '../leads/leads.service.js';
import { Injectable, Logger, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Manager, ManagerDocument } from './schemas/manager.schema.js';
import { CreateManagerDto } from './dto/create-manager.dto.js';
import { UpdateManagerDto } from './dto/update-manager.dto.js';
import { PaginationService } from '../../pagination/pagination.service.js';
import { slugify } from '../../utils/string.util.js';

const MAX_SEARCH_LENGTH = 100;
function sanitizeSearch(input: string): string {
    return input
        .slice(0, MAX_SEARCH_LENGTH)
        .replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

@Injectable()
export class ManagersService {
    private readonly logger = new Logger(ManagersService.name);

    constructor(
        @InjectModel(Manager.name)
        private readonly managerModel: Model<ManagerDocument>,
        @InjectModel(ManagerLead.name)
        private readonly leadModel: Model<ManagerLeadDocument>,
        private readonly paginationService: PaginationService,
        private readonly leadsService: LeadsService,
    ) { }

    private async ensureUniqueSlug(
        base: string,
        excludeId?: string,
    ): Promise<string> {
        const root = slugify(base) || 'manager';
        let slug = root;
        let counter = 1;
        while (true) {
            const query: any = { slug };
            if (excludeId) query._id = { $ne: new Types.ObjectId(excludeId) };
            const existing = await this.managerModel.findOne(query).lean();
            if (!existing) return slug;
            slug = `${root}-${counter++}`;
        }
    }

    /** Shape ligero para listados (home, "todos los Manageros"). */
    private toPublic(doc: any) {
        return {
            slug: doc.slug,
            name: doc.name,
            professionalTitle: doc.professionalTitle,
            website: doc.website,
            isActive: doc.isActive
        };
    }

    /** Shape completo para la página de detalle de un Managero. */
    private toPublicDetail(doc: any) {
        return {
            ...this.toPublic(doc),
            description: doc.description,
            whatsappNumber: doc.whatsappNumber ?? '',
            // contactEmail NO se expone públicamente: es uso interno para el envío
            // de notificaciones del formulario y contacto directo, no un dato de cara al visitante.
        };
    }

    private isManagedUrl(url?: string): url is string {
        if (!url) return false;
        const publicUrl = process.env.MINIO_PUBLIC_URL || '';
        return publicUrl.length > 0 && url.startsWith(publicUrl);
    }

    // ==================== ADMIN ====================

    async create(dto: CreateManagerDto): Promise<ManagerDocument> {
        const slug = await this.ensureUniqueSlug(dto.slug || dto.name);
        const created = await this.managerModel.create({ ...dto, slug });
        this.logger.log(`Manager created: ${created.slug}`);
        return created;
    }

    async findAll(page = 1, limit = 100, search?: string) {
        const filter: any = {};
        if (search) {
            filter.name = { $regex: search, $options: 'i' };
        }
        const query = this.managerModel
            .find(filter)
            .sort({ date: 1 });
        const countQuery = this.managerModel.countDocuments(filter);
        return this.paginationService.paginate<ManagerDocument>(
            query,
            countQuery,
            page,
            limit,
        );
    }

    async findOne(id: string): Promise<ManagerDocument> {
        if (!Types.ObjectId.isValid(id)) {
            throw new NotFoundException('Manager not found');
        }
        const doc = await this.managerModel
            .findById(id)
        if (!doc) throw new NotFoundException('Manager not found');
        return doc;
    }

    async update(id: string, dto: UpdateManagerDto): Promise<ManagerDocument> {
        const current = await this.findOne(id);
        const payload: any = { ...dto };
        if (dto.slug) payload.slug = await this.ensureUniqueSlug(dto.slug, id);
        const doc = await this.managerModel.findByIdAndUpdate(
            id,
            { $set: payload },
            { new: true, runValidators: true },
        );
        if (!doc) throw new NotFoundException('Manager not found');
        return doc;
    }

    async remove(id: string): Promise<void> {
        const doc = await this.managerModel.findByIdAndDelete(id);
        if (!doc) throw new NotFoundException('Manager not found');
        this.logger.log(`Manager deleted: ${doc.slug}`);
    }

    async findLeads(ManagerId: string, page = 1, limit = 20, status?: string) {
        await this.findOne(ManagerId);
        const filter: any = { ManagerId: new Types.ObjectId(ManagerId) };
        if (status) filter.status = status;
        const query = this.leadModel.find(filter).sort({ createdAt: -1 });
        const countQuery = this.leadModel.countDocuments(filter);
        return this.paginationService.paginate<ManagerLeadDocument>(
            query,
            countQuery,
            page,
            limit,
        );
    }

    // ==================== PUBLIC ====================

    async findAllPublic(type?: string, featured?: boolean, search?: string) {
        const filter: any = { isActive: true };
        if (type && type !== 'todos') filter.type = type;
        if (featured !== undefined) filter.featured = featured;
        if (search) {
            const safe = sanitizeSearch(search);
            filter.$or = [
                { name: { $regex: safe, $options: 'i' } },
                { description: { $regex: safe, $options: 'i' } },
            ];
        }
        const docs = await this.managerModel.find(filter).sort({ date: 1 }).lean();
        return docs.map((d) => this.toPublic(d));
    }

    async findOnePublic(slug: string) {
        const doc = await this.managerModel
            .findOne({ slug, isActive: true })
            .lean();
        if (!doc) throw new NotFoundException('Manager not found');
        return this.toPublicDetail(doc);
    }

    async createLead(slug: string, dto: CreateManagerLeadDto) {
        const manager = await this.managerModel.findOne({ slug, isActive: true });
        if (!manager) throw new NotFoundException('Manager not found');

        const lead = await this.leadModel.create({
            managerId: manager.id,
            managerSlug: manager.slug,
            name: dto.name,
            email: dto.email.toLowerCase(),
            phone: dto.phone,
            message: dto.message,
            status: 'NEW',
        });

        this.logger.log(`Manager lead: ${dto.email} -> ${manager.slug}`);

        // El correo se envía DESPUÉS de guardar el lead. Si el envío falla,
        // el lead ya quedó registrado en la base de datos (ver MailService:
        // los errores de correo solo se loggean, nunca se relanzan).
        for (const email of manager.contactEmail || []) {
            await this.leadsService.sendManagerLeadNotification({
                to: email,
                managerName: manager.name,
                leadName: dto.name,
                leadEmail: dto.email,
                leadPhone: dto.phone,
                leadMessage: dto.message,
            });
        }

        return {
            message: 'Consulta enviada correctamente',
            leadId: lead._id,
        };
    }
}