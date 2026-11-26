import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type GalleryLabelDocument = GalleryLabel & Document;

@Schema({ timestamps: true, collection: 'gallery_labels' })
export class GalleryLabel {
  @Prop({ required: true, unique: true, trim: true, type: String })
  slug!: string;

  @Prop({ required: true, trim: true, type: String })
  name!: string;

  @Prop({ default: '', type: String })
  description!: string;

  @Prop({ default: '#3b7ddd', type: String })
  color!: string;

  @Prop({ default: 0, type: Number })
  order!: number;
}

export const GalleryLabelSchema = SchemaFactory.createForClass(GalleryLabel);
