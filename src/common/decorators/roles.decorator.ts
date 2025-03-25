import { SetMetadata } from '@nestjs/common';
import { AUTH_METADATA } from '../constants/auth-metadata.const';

export const Roles = (...roles: string[]) =>
  SetMetadata(AUTH_METADATA.ROLES, roles);
