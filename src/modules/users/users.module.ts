import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';
import { User, UserSchema } from './schemas/user.schema';
import { Role, RoleSchema } from '../roles/schemas/role.schema';
import { PaginationModule } from '../../pagination/pagination.module';
import { HashService } from '../../security/hash.service';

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
export class UsersModule {}
