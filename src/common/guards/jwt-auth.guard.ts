import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
  Inject,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator.js';
import { ErrorCodes } from '../constants/error-codes.js';
import * as jose from 'jose';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(@Inject(Reflector) private reflector: Reflector) { }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) return true;

    const request = context.switchToHttp().getRequest();
    const token =
      request.cookies?.access_token ||
      request.headers.authorization?.replace('Bearer ', '');

    if (!token) {
      throw new UnauthorizedException({
        code: ErrorCodes.UNAUTHORIZED,
        message: 'No token provided',
      });
    }

    try {
      const secretKey = process.env.JWT_ACCESS_SECRET;

      if (!secretKey) {
        throw new Error('JWT_ACCESS_SECRET is not configured');
      }

      const secret = new TextEncoder().encode(secretKey);
      const { payload } = await jose.jwtVerify(token, secret);

      // Exponer tanto `id` como `sub` para compatibilidad con código existente
      // que esperaba el claim JWT crudo (`sub`).
      request.user = {
        id: payload.sub,
        sub: payload.sub,
        email: payload.email,
        role: payload.role as string,
      };
      return true;
    } catch (error) {
      throw new UnauthorizedException({
        code: ErrorCodes.TOKEN_EXPIRED,
        message: 'Token expired or invalid',
      });
    }
  }
}
