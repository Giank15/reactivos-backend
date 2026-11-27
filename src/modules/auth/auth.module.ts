import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import type { StringValue } from 'ms';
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
        ConfigModule,
        JwtModule.registerAsync({
            imports: [ConfigModule],
            inject: [ConfigService],
            useFactory: (config: ConfigService) => {
                const secret = config.get<string>('JWT_ACCESS_SECRET');
                if (!secret) {
                    throw new Error('JWT_ACCESS_SECRET is not configured');
                }
                return {
                    secret,
                    signOptions: {
                        expiresIn: (config.get<string>('JWT_ACCESS_EXPIRES_IN') ??
                            '15m') as StringValue,
                    },
                };
            },
        }),
        RolesModule,
    ],
    controllers: [AuthController],
    providers: [AuthService, HashService, TokenService],
    exports: [AuthService],
})
export class AuthModule { }
