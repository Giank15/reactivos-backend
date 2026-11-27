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
}
const ReagentLabSchema = SchemaFactory.createForClass(ReagentLab);

@Schema({ timestamps: true, collection: 'reagents' })
export class Reagent {
    @Prop({ required: true, unique: true, trim: true, type: String })
    slug!: string;

    @Prop({ type: [ReagentLabSchema], default: [] })
    labs!: ReagentLab[];

    @Prop({ required: true, trim: true, type: String })
    name!: string;

    @Prop({ required: true, enum: REAGENT_CLASSIFICATIONS, index: true, type: String })
    classification!: ReagentClassification;

    @Prop({ default: '', type: String })
    code!: string;

    @Prop({ default: '', type: String })
    formula!: string;

    @Prop({ default: 0, type: Number })
    amount!: number;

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