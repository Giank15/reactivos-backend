import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { Building } from '../../buildings/schemas/building.schema.js';

export type ShelfDocument = Shelf & Document;

@Schema({ timestamps: true, collection: 'shelves' })
export class Shelf {
    @Prop({ required: true, unique: true, trim: true, type: String })
    slug!: string;

    @Prop({ type: Types.ObjectId, ref: Building.name, required: true })
    buildingId!: Types.ObjectId;

    @Prop({ required: true, trim: true, type: String })
    name!: string;

    @Prop({ default: '', type: String })
    description!: string;

    @Prop({ default: true, type: Boolean })
    isActive!: boolean;
}

export const ShelfSchema = SchemaFactory.createForClass(Shelf);