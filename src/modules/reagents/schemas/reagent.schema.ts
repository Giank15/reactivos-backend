import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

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
export class ReagentLab {
    @Prop({ type: Types.ObjectId, ref: 'lab', required: true })
    labId!: Types.ObjectId;

    @Prop({ default: 0, type: Number })
    amount!: number;
}
const ReagentLabSchema = SchemaFactory.createForClass(ReagentLab);

@Schema({ _id: false })
export class ReagentStore {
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
const ReagentStoreSchema = SchemaFactory.createForClass(ReagentStore);

@Schema({ timestamps: true, collection: 'reagents' })
export class Reagent {
    @Prop({ required: true, unique: true, trim: true, type: String })
    slug!: string;

    @Prop({ type: [ReagentLabSchema], default: [] })
    labs!: ReagentLab[];

    @Prop({ type: ReagentStoreSchema, default: () => ({ name: 'Bodega de reactivos', location: '', description: '', amount: 0, shelves: [] }) })
    store!: ReagentStore;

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