import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { JwtPayload, RefreshTokenPayload } from '../types/auth.types.js';

@Injectable()
export class TokenService {
  constructor(
    private readonly jwt: JwtService,
    private readonly cfg: ConfigService,
  ) { }

  generateAccessToken(payload: JwtPayload): Promise<string> {
    return this.jwt.signAsync(payload, {
      secret: this.cfg.getOrThrow('JWT_ACCESS_SECRET'),
      expiresIn: this.cfg.getOrThrow('JWT_ACCESS_EXPIRATION'),
    });
  }

  generateRefreshToken(payload: RefreshTokenPayload): Promise<string> {
    return this.jwt.signAsync(payload, {
      secret: this.cfg.getOrThrow('JWT_REFRESH_SECRET'),
      expiresIn: this.cfg.getOrThrow('JWT_REFRESH_EXPIRATION'),
    });
  }

  verifyRefreshToken(token: string): Promise<RefreshTokenPayload> {
    return this.jwt.verifyAsync<RefreshTokenPayload>(token, {
      secret: this.cfg.getOrThrow('JWT_REFRESH_SECRET'),
    });
  }

  getAccessMaxAgeMs(): number {
    return this.parseDurationMs(this.cfg.getOrThrow('JWT_ACCESS_EXPIRATION'));
  }

  getRefreshMaxAgeMs(): number {
    return this.parseDurationMs(this.cfg.getOrThrow('JWT_REFRESH_EXPIRATION'));
  }

  getRefreshExpirationDate(): Date {
    return new Date(Date.now() + this.getRefreshMaxAgeMs());
  }

  private parseDurationMs(input: string): number {
    const m = /^(\d+)([smhd])$/.exec(input);
    if (!m) throw new Error(`Duración inválida: ${input}`);
    const n = Number(m[1]);
    const mult = { s: 1_000, m: 60_000, h: 3_600_000, d: 86_400_000 }[m[2]]!;
    return n * mult;
  }
}
