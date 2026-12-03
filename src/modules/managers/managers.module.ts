import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Manager, ManagerSchema } from './schemas/manager.schema.js';
import { ManagerLead, ManagerLeadSchema } from './schemas/manager-lead.schema.js';
import { ManagersService } from './managers.service.js';
import { ManagersController } from './managers.controller.js';
import { PaginationModule } from '../../pagination/pagination.module.js';
import { LeadsModule } from '../leads/leads.module.js';

@Module({
    imports: [
        MongooseModule.forFeature([
            { name: Manager.name, schema: ManagerSchema },
            { name: ManagerLead.name, schema: ManagerLeadSchema },
        ]),
        LeadsModule,
        PaginationModule,
    ],
    controllers: [ManagersController],
    providers: [ManagersService],
    exports: [ManagersService, MongooseModule],
})
export class ManagersModule { }