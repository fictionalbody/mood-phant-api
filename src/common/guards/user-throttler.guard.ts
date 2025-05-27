import {
  ExecutionContext,
  Injectable,
  Optional,
  UnauthorizedException,
} from '@nestjs/common';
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
      throw new UnauthorizedException('User ID is required for throttling.');
    }
    console.log('TRACKER:', req.user.id);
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
