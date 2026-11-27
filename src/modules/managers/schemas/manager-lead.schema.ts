import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type ManagerLeadDocument = ManagerLead & Document;

export const LEAD_STATUSES = ['NEW', 'CONTACTED', 'CLOSED'] as const;
export type LeadStatus = (typeof LEAD_STATUSES)[number];

@Schema({ timestamps: true, collection: 'manager_leads' })
export class ManagerLead {
    @Prop({ type: Types.ObjectId, ref: 'manager', required: true, index: true })
    managerId!: Types.ObjectId;

    @Prop({ required: true, type: String })
    managerSlug!: string;

    @Prop({ required: true, trim: true, type: String })
    name!: string;

    @Prop({ required: true, trim: true, lowercase: true, type: String })
    email!: string;

    @Prop({ type: String })
    phone?: string;

    @Prop({ default: '', type: String })
    message!: string;

    @Prop({ required: true, enum: LEAD_STATUSES, default: 'NEW', type: String })
    status!: LeadStatus;
}

export const ManagerLeadSchema = SchemaFactory.createForClass(ManagerLead);