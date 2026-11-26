import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type GalleryDocument = Gallery & Document;
export type GalleryLabel = string;

@Schema({ timestamps: true, collection: 'gallery' })
export class Gallery {
  @Prop({ required: true, unique: true, trim: true, type: String })
  slug!: string;

  @Prop({ required: true, trim: true, type: String })
  name!: string;

  @Prop({ default: '', type: String })
  description!: string;

  @Prop({ required: true, trim: true, default: 'cultural', type: String })
  label!: GalleryLabel;

  @Prop({ required: true, type: String })
  image!: string; // URL del image
}

export const GallerySchema = SchemaFactory.createForClass(Gallery);
