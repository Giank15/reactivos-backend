import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Tool, ToolSchema } from './schemas/tool.schema.js';
import { ToolsService } from './tools.service.js';
import { ToolsController } from './tools.controller.js';
import { PaginationModule } from '../../pagination/pagination.module.js';
import { StorageModule } from '../../storage/storage.module.js';

@Module({
    imports: [
        MongooseModule.forFeature([
            { name: Tool.name, schema: ToolSchema },
        ]),
        StorageModule,
        PaginationModule,
    ],
    controllers: [ToolsController],
    providers: [ToolsService],
    exports: [ToolsService],
})
export class ToolsModule { }