import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { Building } from '../../buildings/schemas/building.schema.js';
import { Shelf } from '../../shelves/schemas/shelf.schema.js';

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
export class ToolBuilding {
    @Prop({ type: Types.ObjectId, ref: Building.name, required: true })
    buildingId!: Types.ObjectId;

    @Prop({ default: 0, type: Number })
    amount!: number;

    @Prop({ type: [{ type: Types.ObjectId, ref: Shelf.name }], default: [] })
    shelfIds!: Types.ObjectId[];
}
const ToolBuildingSchema = SchemaFactory.createForClass(ToolBuilding);

@Schema({ timestamps: true, collection: 'tools' })
export class Tool {
    @Prop({ required: true, unique: true, trim: true, type: String })
    slug!: string;

    @Prop({ type: [ToolBuildingSchema], default: [] })
    buildings!: ToolBuilding[];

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