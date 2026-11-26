import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Gallery, GallerySchema } from './schemas/gallery.schema';
import { GalleryService } from './gallery.service';
import { GalleryController } from './gallery.controller';
import { PaginationModule } from '../../pagination/pagination.module';
import { StorageModule } from '../../storage/storage.module';
import { GalleryLabelsModule } from '../gallery-labels/gallery-labels.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Gallery.name, schema: GallerySchema },
    ]),
    PaginationModule,
    StorageModule,
    GalleryLabelsModule,
  ],
  controllers: [GalleryController],
  providers: [GalleryService],
  exports: [GalleryService],
})
export class GalleryModule { }
