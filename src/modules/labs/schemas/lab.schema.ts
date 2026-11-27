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

    @Prop({ default: true, type: Boolean })
    isActive!: boolean;
}

export const LabSchema = SchemaFactory.createForClass(Lab);