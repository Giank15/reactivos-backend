import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  Logger,
  Inject,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User, UserDocument } from '../users/schemas/user.schema';
import {
  RefreshToken,
  RefreshTokenDocument,
} from './schemas/refresh-token.schema';
import { HashService } from '../../security/hash.service';
import { TokenService } from '../../security/token.service';
import { RolesService } from '../roles/roles.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { ErrorCodes } from '../../common/constants/error-codes';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    @InjectModel(RefreshToken.name)
    private refreshTokenModel: Model<RefreshTokenDocument>,
    @Inject(HashService) private hashService: HashService,
    @Inject(TokenService) private tokenService: TokenService,
    @Inject(RolesService) private rolesService: RolesService,
  ) { }

  async login(dto: LoginDto) {
    const user = await this.userModel.findOne({
      email: dto.email.toLowerCase(),
    }).populate('role').lean();

    if (!user || !user.isActive) {
      throw new UnauthorizedException({
        code: ErrorCodes.INVALID_CREDENTIALS,
        message: 'Invalid credentials',
      });
    }

    const isPasswordValid = await this.hashService.compare(
      dto.password,
      user.password,
    );

    if (!isPasswordValid) {
      throw new UnauthorizedException({
        code: ErrorCodes.INVALID_CREDENTIALS,
        message: 'Invalid credentials',
      });
    }

    const roleData = user.role as any; // Casteamos para que TS no se queje

    const payload = {
      sub: user._id.toString(),
      email: user.email,
      role: user.role,
    };
    const accessToken = await this.tokenService.generateAccessToken(payload);
    const refreshToken = await this.tokenService.generateRefreshToken(payload);

    await this.refreshTokenModel.create({
      token: refreshToken,
      userId: user._id,
      expiresAt: this.tokenService.getRefreshExpirationDate(),
    });

    this.logger.log(`User ${user.email} logged in`);

    return {
      accessToken,
      refreshToken,
      user: {
        id: user._id.toString(),
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        requiresPasswordChange: user.requiresPasswordChange,
      },
    };
  }

  async register(dto: RegisterDto) {
    const existing = await this.userModel.findOne({
      email: dto.email.toLowerCase(),
    });

    if (existing) {
      throw new ConflictException({
        code: ErrorCodes.USER_ALREADY_EXISTS,
        message: 'User already exists',
      });
    }

    const hashedPassword = await this.hashService.hash(dto.password);

    // Self-registration always creates plain USER. Privileged roles must be
    // assigned by an existing admin via the users module.
    const roleDoc = await this.rolesService.findByName('USER');

    if (!roleDoc) {
      throw new ConflictException({
        code: ErrorCodes.VALIDATION_ERROR,
        message: `Role USER does not exist`,
      });
    }

    const user = await this.userModel.create({
      email: dto.email.toLowerCase(),
      password: hashedPassword,
      firstName: dto.firstName,
      lastName: dto.lastName,
      role: (roleDoc as any)._id,
    });

    this.logger.log(`User ${user.email} registered`);

    return {
      id: user._id.toString(),
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
      requiresPasswordChange: user.requiresPasswordChange,
    };
  }

  async refresh(refreshTokenValue: string) {
    let payload;
    try {
      payload = await this.tokenService.verifyRefreshToken(refreshTokenValue);
    } catch {
      throw new UnauthorizedException({
        code: ErrorCodes.REFRESH_TOKEN_EXPIRED,
        message: 'Refresh token expired',
      });
    }

    const storedToken = await this.refreshTokenModel.findOne({
      token: refreshTokenValue,
    });

    if (
      !storedToken ||
      storedToken.revoked ||
      storedToken.expiresAt < new Date()
    ) {
      throw new UnauthorizedException({
        code: ErrorCodes.REFRESH_TOKEN_REVOKED,
        message: 'Refresh token invalid',
      });
    }

    // Rotate: revoke old, create new
    storedToken.revoked = true;
    await storedToken.save();

    const user = await this.userModel.findById(payload.sub).populate('role').lean();

    if (!user || !user.isActive) {
      throw new UnauthorizedException({
        code: ErrorCodes.USER_INACTIVE,
        message: 'User is inactive',
      });
    }

    const newPayload = {
      sub: user._id.toString(),
      email: user.email,
      role: user.role,
    };
    const newAccessToken =
      await this.tokenService.generateAccessToken(newPayload);
    const newRefreshToken =
      await this.tokenService.generateRefreshToken(newPayload);

    await this.refreshTokenModel.create({
      token: newRefreshToken,
      userId: user._id,
      expiresAt: this.tokenService.getRefreshExpirationDate(),
    });

    return {
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
      user: {
        id: user._id.toString(),
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        requiresPasswordChange: user.requiresPasswordChange,
      },
    };
  }

  async logout(refreshTokenValue: string) {
    if (refreshTokenValue) {
      await this.refreshTokenModel.updateMany(
        { token: refreshTokenValue },
        { revoked: true },
      );
    }
    return { message: 'Logged out' };
  }

  async revokeAllUserTokens(userId: string) {
    await this.refreshTokenModel.updateMany(
      { userId, revoked: false },
      { revoked: true },
    );
  }

  async changeFirstPassword(userId: string, dto: ChangePasswordDto) {
    const user = await this.userModel.findById(userId);
    if (!user || !user.isActive) {
      throw new UnauthorizedException({
        code: ErrorCodes.USER_INACTIVE,
        message: 'User is inactive or not found',
      });
    }

    const hashedPassword = await this.hashService.hash(dto.newPassword);
    user.password = hashedPassword;
    user.requiresPasswordChange = false; // Flag cleared
    await user.save();

    this.logger.log(
      `User ${user.email} completed mandatory first password change`,
    );

    return { message: 'Password changed successfully' };
  }

  async validateUser(userId: string) {
    const user = await this.userModel.findById(userId).populate('role').lean();
    if (!user || !user.isActive) {
      throw new UnauthorizedException({
        code: ErrorCodes.USER_INACTIVE,
        message: 'User is inactive or not found',
      });
    }
    return user;
  }
}
