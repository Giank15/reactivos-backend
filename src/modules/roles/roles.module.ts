import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { DiscoveryModule } from '@nestjs/core';
import { RolesService } from './roles.service.js';
import { RolesController } from './roles.controller.js';
import { Role, RoleSchema } from './schemas/role.schema.js';
import { User, UserSchema } from '../users/schemas/user.schema.js';
import { PermissionDiscoveryService } from '../../common/services/permission-discovery.service.js';

@Module({
  imports: [
    DiscoveryModule,
    MongooseModule.forFeature([
      { name: Role.name, schema: RoleSchema },
      { name: User.name, schema: UserSchema },
    ]),
  ],
  controllers: [RolesController],
  providers: [RolesService, PermissionDiscoveryService],
  exports: [RolesService, MongooseModule],
})
export class RolesModule { }
