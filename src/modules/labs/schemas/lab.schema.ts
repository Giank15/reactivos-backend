import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type LabDocument = Lab & Document;

@Schema({ _id: false })
export class LabManager {
    @Prop({ type: Types.ObjectId, ref: 'manager', required: true })
    managerId!: Types.ObjectId;

    @Prop({ required: true, enum: ['responsable', 'pasante'] })
    role!: 'responsable' | 'pasante';
}
const LabManagerSchema = SchemaFactory.createForClass(LabManager);

@Schema({ _id: false })
export class LabEquipment {
    @Prop({ required: true, trim: true, type: String })
    name!: string;

    @Prop({ default: '', type: String })
    description!: string;

    @Prop({ default: '', type: String })
    capacitance!: string;

    @Prop({ default: '', type: String })
    refImage!: string;

    @Prop({ default: '', type: String })
    technicalSpec!: string;

    @Prop({ required: true, enum: ['Medición y volumétricos', 'Contención y mezcla', 'Soporte y sujeción', 'Calentamiento y separación', 'Seguridad y protección'] })
    type!: 'Medición y volumétricos' | 'Contención y mezcla' | 'Soporte y sujeción' | 'Calentamiento y separación' | 'Seguridad y protección';
}
const LabEquipmentSchema = SchemaFactory.createForClass(LabEquipment);

@Schema({ _id: false })
export class LabSupply {
    @Prop({ required: true, trim: true, type: String })
    name!: string;

    @Prop({ default: '', type: String })
    description!: string;

    @Prop({ default: 0, type: Number })
    amount!: number;

    @Prop({ default: '', type: String })
    refImage!: string;

    @Prop({ required: true, enum: ['Fungibles', 'No fungibles'] })
    type!: 'Fungibles' | 'No fungibles';
}
const LabSupplySchema = SchemaFactory.createForClass(LabSupply);

@Schema({ timestamps: true, collection: 'labs' })
export class Lab {
    @Prop({ required: true, unique: true, trim: true, type: String })
    slug!: string;

    @Prop({ type: [LabManagerSchema], default: [] })
    managers!: LabManager[]; // responsable / pasante

    @Prop({ required: true, trim: true, type: String })
    name!: string;

    @Prop({ default: '', type: String })
    location!: string;

    @Prop({ default: '', type: String })
    shortDescription!: string;

    @Prop({ default: '', type: String })
    description!: string;

    @Prop({ type: [String], default: [] })
    shelves!: string[];

    @Prop({ type: [LabEquipmentSchema], default: [] })
    equipments!: LabEquipment[];

    @Prop({ type: [LabSupplySchema], default: [] })
    supplies!: LabSupply[];

    @Prop({ default: true, type: Boolean })
    isActive!: boolean;
}

export const LabSchema = SchemaFactory.createForClass(Lab);