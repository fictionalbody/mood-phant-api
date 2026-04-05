import { ExecutionContext, Injectable, Optional } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import {
  ThrottlerGuard,
  ThrottlerModuleOptions,
  ThrottlerStorage,
} from '@nestjs/throttler';
import { HttpRequest } from '../interfaces';

export const SKIP_THROTTLE_KEY = 'skipThrottle';

@Injectable()
export class UserThrottlerGuard extends ThrottlerGuard {
  protected readonly reflector: Reflector;

  constructor(
    @Optional() options: ThrottlerModuleOptions,
    @Optional() storage: ThrottlerStorage,
    reflector: Reflector,
  ) {
    super(options, storage, reflector);
    this.reflector = reflector;
  }

  protected async getTracker(req: HttpRequest): Promise<string> {
    const user = req.user;

    if (!user?.id) {
      // Unauthenticated (public) endpoints fall back to IP-based tracking.
      const ip =
        (req.headers?.['x-forwarded-for'] as string)?.split(',')[0]?.trim() ??
        req.socket?.remoteAddress ??
        'unknown';
      return ip;
    }
    return user.id;
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const skipThrottle = this.reflector.getAllAndOverride<boolean>(
      SKIP_THROTTLE_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (skipThrottle) {
      return true;
    }
    return super.canActivate(context);
  }
}
