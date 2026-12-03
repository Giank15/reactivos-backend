import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { Manager } from '../../managers/schemas/manager.schema.js';

export type BuildingDocument = Building & Document;

@Schema({ _id: false })
export class BuildingManager {
    @Prop({ type: Types.ObjectId, ref: Manager.name, required: true })
    managerId!: Types.ObjectId;

    @Prop({ required: true, enum: ['responsable', 'pasante'] })
    role!: 'responsable' | 'pasante';
}
const BuildingManagerSchema = SchemaFactory.createForClass(BuildingManager);

@Schema({ _id: false })
export class BuildingEquipment {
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
const BuildingEquipmentSchema = SchemaFactory.createForClass(BuildingEquipment);

@Schema({ _id: false })
export class BuildingSupply {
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
const BuildingSupplySchema = SchemaFactory.createForClass(BuildingSupply);

@Schema({ timestamps: true, collection: 'buildings' })
export class Building {
    @Prop({ required: true, unique: true, trim: true, type: String })
    slug!: string;

    @Prop({ type: [BuildingManagerSchema], default: [] })
    managers!: BuildingManager[]; // responsable / pasante

    @Prop({ required: true, enum: ['Laboratorio', 'Bodega'] })
    type!: 'Laboratorio' | 'Bodega';

    @Prop({ required: true, trim: true, type: String })
    name!: string;

    @Prop({ default: '', type: String })
    location!: string;

    @Prop({ default: '', type: String })
    shortDescription!: string;

    @Prop({ default: '', type: String })
    description!: string;

    @Prop({ type: [BuildingEquipmentSchema], default: [] })
    equipments!: BuildingEquipment[];

    @Prop({ type: [BuildingSupplySchema], default: [] })
    supplies!: BuildingSupply[];

    @Prop({ default: true, type: Boolean })
    isActive!: boolean;
}

export const BuildingSchema = SchemaFactory.createForClass(Building);