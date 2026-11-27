import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { User, UserSchema } from '../users/schemas/user.schema.js';
import { RefreshToken, RefreshTokenSchema } from './schemas/refresh-token.schema.js';
import { HashService } from '../../security/hash.service.js';
import { TokenService } from '../../security/token.service.js';
import { RolesModule } from '../roles/roles.module.js';

@Module({
    imports: [
        MongooseModule.forFeature([
            { name: User.name, schema: UserSchema },
            { name: RefreshToken.name, schema: RefreshTokenSchema },
        ]),
        RolesModule,
    ],
    controllers: [AuthController],
    providers: [AuthService, HashService, TokenService],
    exports: [AuthService],
})
export class AuthModule { }
