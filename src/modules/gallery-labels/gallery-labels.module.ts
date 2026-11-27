import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import {
  GalleryLabel,
  GalleryLabelSchema,
} from './schemas/gallery-label.schema.js';
import { Gallery, GallerySchema } from '../gallery/schemas/gallery.schema.js';
import { GalleryLabelsService } from './gallery-labels.service.js';
import { GalleryLabelsController } from './gallery-labels.controller.js';
import { PaginationModule } from '../../pagination/pagination.module.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: GalleryLabel.name, schema: GalleryLabelSchema },
      { name: Gallery.name, schema: GallerySchema },
    ]),
    PaginationModule,
  ],
  controllers: [GalleryLabelsController],
  providers: [GalleryLabelsService],
  exports: [GalleryLabelsService],
})
export class GalleryLabelsModule { }
