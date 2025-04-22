import { AUTH_METADATA } from '../constants/auth-metadata.const';
import { SetMetadata } from '@nestjs/common';
import { TRoles } from 'src/configs';

export const Roles = (...roles: TRoles[]) =>
  SetMetadata(AUTH_METADATA.ROLES, roles);
