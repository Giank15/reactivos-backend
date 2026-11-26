import { Injectable, OnModuleInit, Logger } from '@nestjs/common';

@Injectable()
export class SecurityConfig implements OnModuleInit {
  private readonly logger = new Logger(SecurityConfig.name);

  onModuleInit() {
    this.validateSecurityConfig();
  }

  private validateSecurityConfig() {
    const requiredEnvVars = [
      'JWT_ACCESS_SECRET',
      'JWT_REFRESH_SECRET',
      'AES_SECRET_KEY',
      'MONGODB_URI',
    ];

    const missing = requiredEnvVars.filter((key) => !process.env[key]);

    if (missing.length > 0) {
      this.logger.error(
        `Missing required environment variables: ${missing.join(', ')}`,
      );
      throw new Error(
        `Security configuration error: Missing ${missing.join(', ')}`,
      );
    }

    // Validate secret lengths
    if (
      process.env.JWT_ACCESS_SECRET &&
      process.env.JWT_ACCESS_SECRET.length < 32
    ) {
      this.logger.warn('JWT_ACCESS_SECRET should be at least 32 characters');
    }

    if (
      process.env.JWT_REFRESH_SECRET &&
      process.env.JWT_REFRESH_SECRET.length < 32
    ) {
      this.logger.warn('JWT_REFRESH_SECRET should be at least 32 characters');
    }

    // Validate production settings
    if (process.env.NODE_ENV === 'production') {
      if (!process.env.MONGODB_URI?.includes('ssl=true')) {
        this.logger.warn('MongoDB should use SSL in production');
      }
      if (process.env.SILO_USE_SSL !== 'true') {
        this.logger.warn('SILO_USE_SSL should be true in production');
      }
      if (!process.env.COOKIE_DOMAIN) {
        this.logger.warn('COOKIE_DOMAIN is unset — auth cookies will fail across subdomains');
      }
    }

    this.logger.log('Security configuration validated successfully');
  }

  getJwtAccessSecret(): string {
    const secret = process.env.JWT_ACCESS_SECRET;
    if (!secret) {
      throw new Error('JWT_ACCESS_SECRET is not defined');
    }
    return secret;
  }

  getJwtRefreshSecret(): string {
    const secret = process.env.JWT_REFRESH_SECRET;
    if (!secret) {
      throw new Error('JWT_REFRESH_SECRET is not defined');
    }
    return secret;
  }

  getAesSecret(): string {
    const secret = process.env.AES_SECRET_KEY;
    if (!secret) {
      throw new Error('AES_SECRET_KEY is not defined');
    }
    return secret;
  }
}
