import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Reagent, ReagentSchema } from './schemas/reagent.schema.js';
import { ReagentsService } from './reagents.service.js';
import { ReagentsController } from './reagents.controller.js';
import { PaginationModule } from '../../pagination/pagination.module.js';
import { StorageModule } from '../../storage/storage.module.js';
import { Building, BuildingSchema } from '../buildings/schemas/building.schema.js';
import { BuildingsModule } from '../buildings/buildings.module.js';
import { Shelf, ShelfSchema } from '../shelves/schemas/shelf.schema.js';
import { ShelvesModule } from '../shelves/shelves.module.js';

@Module({
    imports: [
        MongooseModule.forFeature([
            { name: Reagent.name, schema: ReagentSchema },
            { name: Building.name, schema: BuildingSchema },
            { name: Shelf.name, schema: ShelfSchema },
        ]),
        BuildingsModule,
        ShelvesModule,
        StorageModule,
        PaginationModule,
    ],
    controllers: [ReagentsController],
    providers: [ReagentsService],
    exports: [ReagentsService],
})
export class ReagentsModule { }