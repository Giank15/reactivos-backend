import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Lab, LabSchema } from './schemas/lab.schema.js';
import { LabsService } from './labs.service.js';
import { LabsController } from './labs.controller.js';
import { PaginationModule } from '../../pagination/pagination.module.js';
import { StorageModule } from '../../storage/storage.module.js';

@Module({
    imports: [
        MongooseModule.forFeature([
            { name: Lab.name, schema: LabSchema },
        ]),
        StorageModule,
        PaginationModule,
    ],
    controllers: [LabsController],
    providers: [LabsService],
    exports: [LabsService],
})
export class LabsModule { }