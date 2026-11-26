import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type RoleDocument = Role & Document;

@Schema()
export class Permission {
  @Prop({ type: String, required: true })
  resource!: string;

  @Prop({ type: [String], required: true })
  actions!: string[];
}
const PermissionSchema = SchemaFactory.createForClass(Permission);

@Schema({ timestamps: true, collection: 'roles' })
export class Role {
  @Prop({ required: true, unique: true, uppercase: true, trim: true, type: String })
  name!: string;

  @Prop({ required: false, type: String })
  description?: string;

  @Prop({ type: [PermissionSchema], default: [] })
  permissions!: Permission[];

  /**
   * Roles de sistema (ADMIN, EDITOR, USER): no se pueden borrar ni renombrar.
   * Se marca desde el seeder.
   */
  @Prop({ default: false, type: Boolean })
  isSystem!: boolean;
}

export const RoleSchema = SchemaFactory.createForClass(Role);
