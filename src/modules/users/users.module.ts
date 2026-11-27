import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { UsersController } from './users.controller.js';
import { UsersService } from './users.service.js';
import { User, UserSchema } from './schemas/user.schema.js';
import { Role, RoleSchema } from '../roles/schemas/role.schema.js';
import { PaginationModule } from '../../pagination/pagination.module.js';
import { HashService } from '../../security/hash.service.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: User.name, schema: UserSchema },
      { name: Role.name, schema: RoleSchema },
    ]),
    PaginationModule,
  ],
  controllers: [UsersController],
  providers: [UsersService, HashService],
  exports: [UsersService, MongooseModule],
})
export class UsersModule { }
