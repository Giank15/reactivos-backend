import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type ToolDocument = Tool & Document;

export const TOOL_TYPES = [
    'medicionVolumetricos',
    'contencionMezcla',
    'soporteSujecion',
    'calentamientoSeparacion',
    'seguridadProteccion',
] as const;
export type ToolType = (typeof TOOL_TYPES)[number];

export const TOOL_MATERIALS = [
    'vidrio',
    'plastico',
    'porcelana',
    'metal',
] as const;
export type ToolMaterial = (typeof TOOL_MATERIALS)[number];

@Schema({ _id: false })
export class ToolLab {
    @Prop({ type: Types.ObjectId, ref: 'lab', required: true })
    labId!: Types.ObjectId;

    @Prop({ default: 0, type: Number })
    amount!: number;
}
const ToolLabSchema = SchemaFactory.createForClass(ToolLab);

@Schema({ _id: false })
export class ToolStore {
    @Prop({ required: true, trim: true, type: String, default: 'Bodega de reactivos' })
    name!: string;

    @Prop({ default: '', type: String })
    location!: string;

    @Prop({ default: '', type: String })
    description!: string;

    @Prop({ default: 0, type: Number })
    amount!: number;

    @Prop({ type: [String], default: [] })
    shelves!: string[];
}
const ToolStoreSchema = SchemaFactory.createForClass(ToolStore);

@Schema({ timestamps: true, collection: 'tools' })
export class Tool {
    @Prop({ required: true, unique: true, trim: true, type: String })
    slug!: string;

    @Prop({ type: [ToolLabSchema], default: [] })
    labs!: ToolLab[];

    @Prop({ type: ToolStoreSchema, default: () => ({ name: 'Bodega', location: '', description: '', amount: 0, shelves: [] }) })
    store!: ToolStore;

    @Prop({ required: true, trim: true, type: String })
    name!: string;

    @Prop({ required: true, enum: TOOL_TYPES, index: true, type: String })
    type!: ToolType;

    @Prop({ required: true, enum: TOOL_MATERIALS, index: true, type: String })
    material!: ToolMaterial;

    @Prop({ default: '', type: String })
    modelName!: string;

    @Prop({ default: '', type: String })
    capacitance!: string;

    @Prop({ default: 0, type: Number })
    totalAmount!: number;

    @Prop({ default: '', type: String })
    shortDescription!: string;

    @Prop({ default: '', type: String })
    description!: string;

    @Prop({ default: '', type: String })
    refImage!: string;

    @Prop({ default: '', type: String })
    certificateImage!: string;

    @Prop({ default: '', type: String })
    technicalSpec!: string;

    @Prop({ default: true, type: Boolean })
    isCertified!: boolean;

    @Prop({ default: true, type: Boolean })
    isActive!: boolean;
}

export const ToolSchema = SchemaFactory.createForClass(Tool);