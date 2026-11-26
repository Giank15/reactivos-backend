import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { DatabaseSeederService } from './database-seeder.service.js';
import { RolesModule } from '../../modules/roles/roles.module.js';
import { User, UserSchema } from '../../modules/users/schemas/user.schema.js';
import { Role, RoleSchema } from '../../modules/roles/schemas/role.schema.js';
import { HashService } from '../../security/hash.service.js';

@Module({
    imports: [
        // 1. Registramos los modelos que el seeder necesita inyectar
        MongooseModule.forFeature([
            { name: User.name, schema: UserSchema },
            { name: Role.name, schema: RoleSchema },
        ]),
        // 2. Importamos los módulos que proveen los servicios necesarios
        RolesModule,
    ],
    providers: [DatabaseSeederService, HashService],
})
export class DatabaseSeederModule { }