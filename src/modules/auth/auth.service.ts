import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  Logger,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { createHash } from 'node:crypto';

import { User, UserDocument } from '../users/schemas/user.schema.js';
import {
  RefreshToken,
  RefreshTokenDocument,
} from './schemas/refresh-token.schema.js';
import { HashService } from '../../security/hash.service.js';
import { TokenService } from '../../security/token.service.js';
import { RolesService } from '../roles/roles.service.js';
import { LoginDto } from './dto/login.dto.js';
import { RegisterDto } from './dto/register.dto.js';
import { ChangePasswordDto } from './dto/change-password.dto.js';
import { ErrorCodes } from '../../common/constants/error-codes.js';
import {
  AuthResponse,
  AuthUser,
  AuthUserView,
  JwtPayload,
  RefreshTokenPayload,
  RoleDetail,
} from '../../types/auth.types.js';

/**
 * Señal interna para distinguir "reuso de refresh token" (revocar toda la
 * cadena del usuario) de "token inválido/expirado" (solo 401). Se lanza
 * dentro de la transacción y se maneja fuera para que la revocación masiva
 * no se revierta con el rollback.
 */
class ReuseDetectedError extends Error {
  constructor(public readonly userId: Types.ObjectId) {
    super('Refresh token reuse detected');
  }
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    @InjectModel(RefreshToken.name)
    private readonly refreshTokenModel: Model<RefreshTokenDocument>,
    private readonly hashService: HashService,
    private readonly tokenService: TokenService,
    private readonly rolesService: RolesService,
  ) { }

  // -----------------------------------------------------------------
  // Login
  // -----------------------------------------------------------------

  async login(
    dto: LoginDto,
    meta: { ip?: string; userAgent?: string } = {},
  ): Promise<AuthResponse> {
    const email = dto.email.toLowerCase().trim();

    const user = await this.userModel.findOne({ email }).populate('role').lean();

    if (!user || !user.isActive) {
      throw new UnauthorizedException({
        code: ErrorCodes.INVALID_CREDENTIALS,
        message: 'Invalid credentials',
      });
    }

    const valid = await this.hashService.compare(dto.password, user.password);
    if (!valid) {
      throw new UnauthorizedException({
        code: ErrorCodes.INVALID_CREDENTIALS,
        message: 'Invalid credentials',
      });
    }

    const tokens = await this.issueTokens(user, meta);
    this.logger.log(`login ok user=${user.email}`);
    return { ...tokens, user: this.toUserView(user) };
  }

  // -----------------------------------------------------------------
  // Register (self-registration → siempre rol USER)
  // -----------------------------------------------------------------

  async register(dto: RegisterDto): Promise<AuthUserView> {
    const email = dto.email.toLowerCase().trim();

    const existing = await this.userModel.findOne({ email });
    if (existing) {
      throw new ConflictException({
        code: ErrorCodes.USER_ALREADY_EXISTS,
        message: 'User already exists',
      });
    }

    const roleDoc = await this.rolesService.findByName('USER');
    if (!roleDoc) {
      throw new ConflictException({
        code: ErrorCodes.VALIDATION_ERROR,
        message: 'Role USER does not exist',
      });
    }

    // Mongoose añade `_id` al documento en runtime, pero la clase `Role` no lo
    // declara. Casteamos localmente para acceder sin `as any` (que además
    // desactivaría el chequeo de tipos en `create`).
    const role = roleDoc as typeof roleDoc & { _id: Types.ObjectId };

    const hashedPassword = await this.hashService.hash(dto.password);

    const user = await this.userModel.create({
      email,
      password: hashedPassword,
      firstName: dto.firstName,
      lastName: dto.lastName,
      role: role._id,
    });

    this.logger.log(`register ok user=${user.email}`);

    // role ya está en memoria; construimos la vista sin re-query.
    return {
      id: user._id.toString(),
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: role.name,
      roleDetail: {
        _id: role._id.toString(),
        name: role.name,
        description: role.description,
        permissions: (role.permissions ?? []).map((p) => ({
          resource: p.resource,
          actions: p.actions,
        })),
        isSystem: role.isSystem,
      },
      requiresPasswordChange: user.requiresPasswordChange,
    };
  }

  // -----------------------------------------------------------------
  // Refresh (rotación atómica + detección de reuso)
  // -----------------------------------------------------------------

  async refresh(
    rawToken: string,
    meta: { ip?: string; userAgent?: string } = {},
  ): Promise<AuthResponse> {
    let payload: RefreshTokenPayload;
    try {
      payload = await this.tokenService.verifyRefreshToken(rawToken);
    } catch {
      throw new UnauthorizedException({
        code: ErrorCodes.REFRESH_TOKEN_EXPIRED,
        message: 'Refresh token expired or invalid',
      });
    }

    if (!Types.ObjectId.isValid(payload.jti)) {
      throw new UnauthorizedException({
        code: ErrorCodes.REFRESH_TOKEN_EXPIRED,
        message: 'Refresh token expired or invalid',
      });
    }

    const tokenHash = this.sha256(rawToken);

    const user = await this.userModel
      .findById(payload.sub)
      .populate('role')
      .lean();

    if (!user || !user.isActive) {
      throw new UnauthorizedException({
        code: ErrorCodes.USER_INACTIVE,
        message: 'User inactive',
      });
    }

    // Preparamos el nuevo token ANTES de tocar la BD.
    const newJti = new Types.ObjectId();
    const newRefreshToken = await this.tokenService.generateRefreshToken({
      sub: user._id.toString(),
      jti: newJti.toHexString(),
    });
    const newHash = this.sha256(newRefreshToken);

    const session = await this.refreshTokenModel.db.startSession();
    try {
      await session.withTransaction(async () => {
        const current = await this.refreshTokenModel.findOne(
          {
            _id: new Types.ObjectId(payload.jti),
            tokenHash,
          },
          null,
          { session },
        );

        if (!current) {
          // Token inexistente o hash no coincide (firma válida pero no emitida
          // por nosotros, o ya purgado por TTL). 401 sin revocar cadena.
          throw new UnauthorizedException({
            code: ErrorCodes.REFRESH_TOKEN_REVOKED,
            message: 'Refresh token invalid',
          });
        }

        if (current.revokedAt) {
          // Reuso: token válido que ya fue rotado o revocado.
          throw new ReuseDetectedError(user._id);
        }

        if (current.expiresAt <= new Date()) {
          throw new UnauthorizedException({
            code: ErrorCodes.REFRESH_TOKEN_EXPIRED,
            message: 'Refresh token expired',
          });
        }

        const revoked = await this.refreshTokenModel.updateOne(
          { _id: current._id, revokedAt: null },
          {
            $set: {
              revokedAt: new Date(),
              replacedBy: newJti.toHexString(),
            },
          },
          { session },
        );

        if (revoked.modifiedCount !== 1) {
          // Race: otra request rotó este mismo token entre el find y el update.
          throw new ReuseDetectedError(user._id);
        }

        await this.refreshTokenModel.create(
          [
            {
              _id: newJti,
              userId: user._id,
              tokenHash: newHash,
              ip: meta.ip ?? null,
              userAgent: meta.userAgent ?? null,
              expiresAt: this.tokenService.getRefreshExpirationDate(),
            },
          ],
          { session },
        );
      });
    } catch (e) {
      if (e instanceof ReuseDetectedError) {
        // Fuera de la transacción (ya abortada) para que la revocación masiva
        // persista. Mitiga robo de refresh token: si alguien reusa uno viejo,
        // se invalidan todas las sesiones activas del usuario.
        await this.refreshTokenModel.updateMany(
          { userId: e.userId, revokedAt: null },
          { $set: { revokedAt: new Date() } },
        );
        this.logger.warn(`refresh reuse detected user=${user.email}`);
        throw new UnauthorizedException({
          code: ErrorCodes.REFRESH_TOKEN_REVOKED,
          message: 'Refresh token reuse detected',
        });
      }
      throw e;
    } finally {
      await session.endSession();
    }

    const accessToken = await this.tokenService.generateAccessToken({
      sub: user._id.toString(),
      email: user.email,
      role: this.resolveRoleName(user.role),
    });

    return { accessToken, refreshToken: newRefreshToken, user: this.toUserView(user) };
  }

  // -----------------------------------------------------------------
  // Logout — idempotente
  // -----------------------------------------------------------------

  async logout(rawToken?: string): Promise<{ message: string }> {
    if (!rawToken) return { message: 'Logged out' };
    try {
      const payload = await this.tokenService.verifyRefreshToken(rawToken);
      if (Types.ObjectId.isValid(payload.jti)) {
        await this.refreshTokenModel.updateOne(
          {
            _id: new Types.ObjectId(payload.jti),
            tokenHash: this.sha256(rawToken),
            revokedAt: null,
          },
          { $set: { revokedAt: new Date() } },
        );
      }
    } catch {
      // Logout siempre "ok" al cliente (no filtra si el token era válido).
    }
    return { message: 'Logged out' };
  }

  // -----------------------------------------------------------------
  // Cambio de contraseña forzado (primer login)
  // -----------------------------------------------------------------

  async changeFirstPassword(
    userId: string,
    dto: ChangePasswordDto,
  ): Promise<{ message: string }> {
    const user = await this.userModel.findById(userId);
    if (!user || !user.isActive) {
      throw new UnauthorizedException({
        code: ErrorCodes.USER_INACTIVE,
        message: 'User inactive or not found',
      });
    }

    if (!user.requiresPasswordChange) {
      throw new ConflictException({
        code: ErrorCodes.VALIDATION_ERROR,
        message: 'Password change not required',
      });
    }

    user.password = await this.hashService.hash(dto.newPassword);
    user.requiresPasswordChange = false;
    await user.save();

    // Higiene: revocar refresh activos → obliga re-login.
    await this.revokeAllUserTokens(user._id.toString());

    this.logger.log(`first-password-changed user=${user.email}`);
    return { message: 'Password changed successfully' };
  }

  // -----------------------------------------------------------------
  // Revocación masiva (usada por users module y changeFirstPassword)
  // -----------------------------------------------------------------

  async revokeAllUserTokens(userId: string): Promise<void> {
    if (!Types.ObjectId.isValid(userId)) return;
    await this.refreshTokenModel.updateMany(
      { userId: new Types.ObjectId(userId), revokedAt: null },
      { $set: { revokedAt: new Date() } },
    );
  }

  // -----------------------------------------------------------------
  // validateUser (consumido por guards/estrategias)
  // -----------------------------------------------------------------

  async validateUser(userId: string) {
    const user = await this.userModel
      .findById(userId)
      .populate('role')
      .lean();
    if (!user || !user.isActive) {
      throw new UnauthorizedException({
        code: ErrorCodes.USER_INACTIVE,
        message: 'User is inactive or not found',
      });
    }
    return user;
  }

  // -----------------------------------------------------------------
  // Helpers
  // -----------------------------------------------------------------

  private async issueTokens(
    user: { _id: Types.ObjectId; email: string; role: unknown },
    meta: { ip?: string; userAgent?: string },
  ): Promise<{ accessToken: string; refreshToken: string }> {
    const accessPayload: JwtPayload = {
      sub: user._id.toString(),
      email: user.email,
      role: this.resolveRoleName(user.role),
    };
    const accessToken = await this.tokenService.generateAccessToken(accessPayload);

    const jti = new Types.ObjectId();
    const refreshToken = await this.tokenService.generateRefreshToken({
      sub: user._id.toString(),
      jti: jti.toHexString(),
    });
    const tokenHash = this.sha256(refreshToken);

    await this.refreshTokenModel.create({
      _id: jti,
      userId: user._id,
      tokenHash,
      ip: meta.ip ?? null,
      userAgent: meta.userAgent ?? null,
      expiresAt: this.tokenService.getRefreshExpirationDate(),
    });

    return { accessToken, refreshToken };
  }

  private sha256(input: string): string {
    return createHash('sha256').update(input).digest('hex');
  }

  /**
   * Extrae el `name` del rol poblado. Requiere `.populate('role')` en la query.
   */
  private resolveRoleName(role: unknown): string {
    if (!role) {
      throw new Error('User role not resolved — apply .populate("role")');
    }
    if (typeof role === 'object' && role !== null && 'name' in role) {
      return (role as { name: string }).name;
    }
    throw new Error('User role not populated — apply .populate("role")');
  }

  /**
   * Extrae el detalle del rol poblado, incluyendo permisos. Elimina el `_id`
   * de los subdocumentos de permiso (el schema `Permission` no tiene
   * `_id: false`, así que Mongoose los persiste; no los queremos en la sesión).
   */
  private resolveRoleDetail(role: unknown): RoleDetail {
    if (!role) {
      throw new Error('User role not resolved — apply .populate("role")');
    }
    if (
      typeof role === 'object' &&
      role !== null &&
      'name' in role &&
      '_id' in role
    ) {
      const r = role as {
        _id: Types.ObjectId;
        name: string;
        description?: string;
        permissions?: Array<{ resource: string; actions: string[] }>;
        isSystem?: boolean;
      };
      return {
        _id: r._id.toString(),
        name: r.name,
        description: r.description,
        permissions: (r.permissions ?? []).map((p) => ({
          resource: p.resource,
          actions: p.actions,
        })),
        isSystem: r.isSystem,
      };
    }
    throw new Error('User role not populated — apply .populate("role")');
  }

  private toUserView(user: {
    _id: Types.ObjectId;
    email: string;
    firstName: string;
    lastName: string;
    role: unknown;
    requiresPasswordChange: boolean;
  }): AuthUserView {
    return {
      id: user._id.toString(),
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: this.resolveRoleName(user.role),
      roleDetail: this.resolveRoleDetail(user.role),
      requiresPasswordChange: user.requiresPasswordChange,
    };
  }
}