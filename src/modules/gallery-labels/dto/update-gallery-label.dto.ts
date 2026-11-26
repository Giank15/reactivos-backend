import { PartialType } from '@nestjs/mapped-types';
import { CreateGalleryLabelDto } from './create-gallery-label.dto';

export class UpdateGalleryLabelDto extends PartialType(CreateGalleryLabelDto) {}
