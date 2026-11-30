import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Tool, ToolSchema } from './schemas/tool.schema.js';
import { ToolsService } from './tools.service.js';
import { ToolsController } from './tools.controller.js';
import { PaginationModule } from '../../pagination/pagination.module.js';
import { StorageModule } from '../../storage/storage.module.js';
import { Building, BuildingSchema } from '../buildings/schemas/building.schema.js';
import { BuildingsModule } from '../buildings/buildings.module.js';
import { Shelf, ShelfSchema } from '../shelves/schemas/shelf.schema.js';
import { ShelvesModule } from '../shelves/shelves.module.js';

@Module({
    imports: [
        MongooseModule.forFeature([
            { name: Tool.name, schema: ToolSchema },
            { name: Building.name, schema: BuildingSchema },
            { name: Shelf.name, schema: ShelfSchema },
        ]),
        BuildingsModule,
        ShelvesModule,
        StorageModule,
        PaginationModule,
    ],
    controllers: [ToolsController],
    providers: [ToolsService],
    exports: [ToolsService],
})
export class ToolsModule { }