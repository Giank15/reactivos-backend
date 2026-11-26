import { Injectable, ExecutionContext } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';

@Injectable()
export class LoginThrottleGuard extends ThrottlerGuard {
  protected async getTracker(req: Record<string, any>): Promise<string> {
    // Track by IP and email combination for login attempts
    const email = req.body?.email || 'unknown';
    const ip = req.ip || req.connection.remoteAddress || 'unknown';
    return `login:${ip}:${email}`;
  }

  protected async throwThrottlingException(
    context: ExecutionContext,
  ): Promise<void> {
    const request = context.switchToHttp().getRequest();
    const email = request.body?.email || 'unknown';
    const ip = request.ip || 'unknown';

    // Log suspicious activity
    console.warn(`[SECURITY] Too many login attempts for ${email} from ${ip}`);

    throw new Error('Too many login attempts. Please try again later.');
  }
}
