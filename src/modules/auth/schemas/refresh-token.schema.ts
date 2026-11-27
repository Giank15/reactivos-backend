import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type RefreshTokenDocument = RefreshToken & Document;

@Schema({ timestamps: true, collection: 'refresh_tokens' })
export class RefreshToken {
    @Prop({ required: true, unique: true, type: String })
    tokenHash!: string;

    @Prop({ required: true, type: Types.ObjectId, ref: 'User' })
    userId!: Types.ObjectId;

    @Prop({ required: true, type: Date })
    expiresAt!: Date;

    @Prop({ default: null, type: Date })
    revokedAt!: Date | null;

    // jti del token que reemplazó a este (trazabilidad de cadena).
    @Prop({ type: String, default: null })
    replacedBy!: string | null;

    @Prop({ type: String, default: null })
    ip!: string | null;

    @Prop({ type: String, default: null })
    userAgent!: string | null;
}

export const RefreshTokenSchema = SchemaFactory.createForClass(RefreshToken);
