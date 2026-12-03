import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { Building } from '../../buildings/schemas/building.schema.js';
import { Shelf } from '../../shelves/schemas/shelf.schema.js';

export type ReagentDocument = Reagent & Document;

export const REAGENT_CLASSIFICATIONS = [
    'acidos',
    'oxidantes',
    'cancerigenosToxicosInflamables',
    'sales',
    'sulfatosSulfitos',
    'basesOxidosMetales',
    'solidosOrganicosColorantesInertes',
] as const;
export type ReagentClassification = (typeof REAGENT_CLASSIFICATIONS)[number];

@Schema({ _id: false })
export class ReagentBuilding {
    @Prop({ type: Types.ObjectId, ref: Building.name, required: true })
    buildingId!: Types.ObjectId;

    @Prop({ default: 0, type: Number })
    amount!: number;

    @Prop({ type: [{ type: Types.ObjectId, ref: Shelf.name }], default: [] })
    shelfIds!: Types.ObjectId[];
}
const ReagentBuildingSchema = SchemaFactory.createForClass(ReagentBuilding);

@Schema({ timestamps: true, collection: 'reagents' })
export class Reagent {
    @Prop({ required: true, unique: true, trim: true, type: String })
    slug!: string;

    @Prop({ type: [ReagentBuildingSchema], default: [] })
    buildings!: ReagentBuilding[];

    @Prop({ required: true, trim: true, type: String })
    name!: string;

    @Prop({ required: true, enum: REAGENT_CLASSIFICATIONS, index: true, type: String })
    classification!: ReagentClassification;

    @Prop({ default: '', type: String })
    code!: string;

    @Prop({ default: '', type: String })
    formula!: string;

    @Prop({ default: 0, type: Number })
    totalAmount!: number;

    @Prop({ default: '', type: String })
    shortDescription!: string;

    @Prop({ default: '', type: String })
    description!: string;

    @Prop({ default: '', type: String })
    refImage!: string;

    @Prop({ default: '', type: String })
    technicalSpec!: string;

    @Prop({ default: true, type: Boolean })
    isActive!: boolean;
}

export const ReagentSchema = SchemaFactory.createForClass(Reagent);