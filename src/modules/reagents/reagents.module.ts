import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Reagent, ReagentSchema } from './schemas/reagent.schema.js';
import { ReagentsService } from './reagents.service.js';
import { ReagentsController } from './reagents.controller.js';
import { PaginationModule } from '../../pagination/pagination.module.js';
import { StorageModule } from '../../storage/storage.module.js';

@Module({
    imports: [
        MongooseModule.forFeature([
            { name: Reagent.name, schema: ReagentSchema },
        ]),
        StorageModule,
        PaginationModule,
    ],
    controllers: [ReagentsController],
    providers: [ReagentsService],
    exports: [ReagentsService],
})
export class ReagentsModule { }