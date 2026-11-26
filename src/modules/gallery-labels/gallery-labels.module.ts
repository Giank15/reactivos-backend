import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import {
  GalleryLabel,
  GalleryLabelSchema,
} from './schemas/gallery-label.schema';
import { Gallery, GallerySchema } from '../gallery/schemas/gallery.schema';
import { GalleryLabelsService } from './gallery-labels.service';
import { GalleryLabelsController } from './gallery-labels.controller';
import { PaginationModule } from '../../pagination/pagination.module';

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
export class GalleryLabelsModule {}
