import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Building, BuildingSchema } from './schemas/building.schema.js';
import { BuildingsService } from './buildings.service.js';
import { BuildingsController } from './buildings.controller.js';
import { PaginationModule } from '../../pagination/pagination.module.js';
import { StorageModule } from '../../storage/storage.module.js';
import { Manager, ManagerSchema } from '../managers/schemas/manager.schema.js';
import { ManagersModule } from '../managers/managers.module.js';

@Module({
    imports: [
        MongooseModule.forFeature([
            { name: Building.name, schema: BuildingSchema },
            { name: Manager.name, schema: ManagerSchema },
        ]),
        ManagersModule,
        StorageModule,
        PaginationModule,
    ],
    controllers: [BuildingsController],
    providers: [BuildingsService],
    exports: [BuildingsService, MongooseModule],
})
export class BuildingsModule { }