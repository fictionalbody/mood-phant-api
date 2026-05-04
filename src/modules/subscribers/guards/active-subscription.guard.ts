import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';

import { HttpRequest } from 'src/common/interfaces';
import { SubscribersService } from '../subscribers.service';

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
