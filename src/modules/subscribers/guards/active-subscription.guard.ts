import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';

import { HttpRequest } from 'src/common/interfaces';
import { SubscribersService } from '../subscribers.service';

/**
 * Use **opt-in** on controllers or routes that expose premium product data.
 * Delegates to `SubscribersService.ensureProductAccess` (DB-backed; not JWT role).
 *
 * Compose with global `JwtAuthGuard`: missing `request.user` yields 401 Unauthorized.
 */
@Injectable()
export class ActiveSubscriptionGuard implements CanActivate {
  constructor(private readonly subscribersService: SubscribersService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<HttpRequest>();
    const userId = request.user?.id;
    if (!userId) {
      throw new UnauthorizedException();
    }
    await this.subscribersService.ensureProductAccess(userId);
    return true;
  }
}
