import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type ManagerDocument = Manager & Document;

@Schema({ timestamps: true, collection: 'managers' })
export class Manager {
    @Prop({ required: true, unique: true, trim: true, type: String })
    slug!: string;

    @Prop({ required: true, trim: true, type: String })
    name!: string;

    @Prop({ default: '', type: String })
    professionalTitle!: string;

    @Prop({ default: '', type: String })
    description!: string;

    @Prop({ default: '', type: String })
    website?: string; // a dónde redirige el botón

    @Prop({ default: '593983053579', trim: true, type: String })
    whatsappNumber!: string;

    @Prop({ type: [String], default: [] })
    contactEmail!: string[]; // correo al que llegan los leads

    @Prop({ default: true, type: Boolean })
    isActive!: boolean;
}

export const ManagerSchema = SchemaFactory.createForClass(Manager);