import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Shelf, ShelfSchema } from './schemas/shelf.schema.js';
import { ShelvesService } from './shelves.service.js';
import { ShelvesController } from './shelves.controller.js';
import { PaginationModule } from '../../pagination/pagination.module.js';
import { StorageModule } from '../../storage/storage.module.js';
import { BuildingsModule } from '../buildings/buildings.module.js';
import { Building, BuildingSchema } from '../buildings/schemas/building.schema.js';

@Module({
    imports: [
        MongooseModule.forFeature([
            { name: Shelf.name, schema: ShelfSchema },
            { name: Building.name, schema: BuildingSchema },
        ]),
        BuildingsModule,
        StorageModule,
        PaginationModule,
    ],
    controllers: [ShelvesController],
    providers: [ShelvesService],
    exports: [ShelvesService, MongooseModule],
})
export class ShelvesModule { }