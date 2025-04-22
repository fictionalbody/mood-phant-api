import {
  BadRequestException,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';

import { AUTH_METADATA } from '../constants/auth-metadata.const';
import { HttpRequest } from '../interfaces/http-request.interface';
import { Reflector } from '@nestjs/core';
import { ResourceOwnerMetadata } from '../interfaces';

@Injectable()
export class OwnershipGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<HttpRequest>();
    const user = request.user;

    const ownerMetadata = this.reflector.get<ResourceOwnerMetadata>(
      AUTH_METADATA.RESOURCE_OWNER,
      context.getHandler(),
    );

    if (!ownerMetadata) {
      return true;
    }

    // if (user.role === ROLES.ADMIN) {
    //   return true;
    // }

    let resourceId: string | null = null;

    if (ownerMetadata.source) {
      resourceId = request[ownerMetadata.source]?.[ownerMetadata.key];
    }
    if (!resourceId) {
      throw new BadRequestException(
        // `Missing required resource ID: ${ownerMetadata}`,
        `Missing required resource ID`,
      );
    }

    if (resourceId !== user.id) {
      throw new ForbiddenException(
        'You do not have permission to modify this resource',
      );
    }

    return true;
  }
}
