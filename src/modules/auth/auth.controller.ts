import {
  Controller,
  Post,
  Get,
  Body,
  Res,
  Req,
  HttpCode,
  HttpStatus,
  UnauthorizedException,
  UseGuards,
  Inject,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { Throttle } from '@nestjs/throttler';
import { AuthService } from './auth.service.js';
import { TokenService } from '../../security/token.service.js';
import { LoginDto } from './dto/login.dto.js';
import { RegisterDto } from './dto/register.dto.js';
import { ChangePasswordDto } from './dto/change-password.dto.js';
import { Public } from '../../common/decorators/public.decorator.js';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { ErrorCodes } from '../../common/constants/error-codes.js';
import { LoginThrottleGuard } from '../../common/guards/login-throttle.guard.js';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    @Inject(AuthService) private readonly authService: AuthService,
    @Inject(TokenService) private readonly tokenService: TokenService,
  ) { }

  // ==================== PUBLIC ====================

  @Public()
  @Post('login')
  @ApiOperation({ summary: 'Post an users login' })
  @HttpCode(HttpStatus.OK)
  @UseGuards(LoginThrottleGuard)
  @Throttle({ default: { limit: 5, ttl: 60000 } }) // 5 intentos por minuto
  async login(
    @Body() dto: LoginDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.authService.login(dto);

    this.setTokenCookies(res, result.accessToken, result.refreshToken);

    return { user: result.user };
  }

  @Public()
  @Post('register')
  @ApiOperation({ summary: 'Pots an users register' })
  @HttpCode(HttpStatus.CREATED)
  @Throttle({ default: { limit: 3, ttl: 3600000 } }) // 3 registros por hora
  async register(@Body() dto: RegisterDto) {
    const user = await this.authService.register(dto);
    return { user };
  }

  @Public()
  @Post('refresh')
  @ApiOperation({ summary: 'Post an users refresh' })
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60000 } }) // 10 refresh por minuto
  async refresh(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const refreshToken = req.cookies?.refresh_token;

    if (!refreshToken) {
      throw new UnauthorizedException({
        code: ErrorCodes.REFRESH_TOKEN_EXPIRED,
        message: 'No refresh token',
      });
    }

    const result = await this.authService.refresh(refreshToken);

    this.setTokenCookies(res, result.accessToken, result.refreshToken);

    return { user: result.user };
  }

  // ==================== ADMIN ====================

  @ApiBearerAuth()
  @Post('logout')
  @ApiOperation({ summary: 'POst an users logout' })
  @HttpCode(HttpStatus.OK)
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const refreshToken = req.cookies?.refresh_token;
    await this.authService.logout(refreshToken);

    const isProduction = process.env.NODE_ENV === 'production';
    const domain =
      isProduction && process.env.COOKIE_DOMAIN
        ? process.env.COOKIE_DOMAIN
        : undefined;
    const cookieOptions = {
      httpOnly: true,
      secure: isProduction,
      sameSite: (isProduction ? 'lax' : 'strict') as 'lax' | 'strict',
      domain,
      path: '/',
    };

    res.clearCookie('access_token', cookieOptions);
    res.clearCookie('refresh_token', cookieOptions);

    return { message: 'Logged out' };
  }

  @ApiBearerAuth()
  @Get('me')
  @ApiOperation({ summary: 'Get my user' })
  @HttpCode(HttpStatus.OK)
  async me(@Req() req: Request) {
    // JwtAuthGuard ensures req.user is set
    const jwtUser = (req as any).user;
    const user = await this.authService.validateUser(jwtUser.id);

    return {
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

  @ApiBearerAuth()
  @Post('change-first-password')
  @ApiOperation({ summary: 'Post for change first password' })
  @HttpCode(HttpStatus.OK)
  async changeFirstPassword(
    @Req() req: Request,
    @Body() dto: ChangePasswordDto,
  ) {
    const jwtUser = (req as any).user;
    return this.authService.changeFirstPassword(jwtUser.id, dto);
  }

  private setTokenCookies(
    res: Response,
    accessToken: string,
    refreshToken: string,
  ) {
    const isProduction = process.env.NODE_ENV === 'production';

    const domain =
      isProduction && process.env.COOKIE_DOMAIN
        ? process.env.COOKIE_DOMAIN
        : undefined;

    res.cookie('access_token', accessToken, {
      httpOnly: true,
      secure: isProduction,
      sameSite: isProduction ? 'lax' : 'strict',
      domain,
      maxAge: this.tokenService.getAccessMaxAgeMs(),
      path: '/',
    });

    res.cookie('refresh_token', refreshToken, {
      httpOnly: true,
      secure: isProduction,
      sameSite: isProduction ? 'lax' : 'strict',
      domain,
      maxAge: this.tokenService.getRefreshMaxAgeMs(),
      path: '/',
    });
  }
}
