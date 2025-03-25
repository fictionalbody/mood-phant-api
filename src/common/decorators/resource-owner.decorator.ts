import { SetMetadata } from '@nestjs/common';
import { AUTH_METADATA } from '../constants/auth-metadata.const';
import {
  ResourceKey,
  ResourceOwnerMetadata,
  ResourceSource,
} from '../interfaces';

export const ResourceOwner = (
  key: ResourceKey = 'id',
  source: ResourceSource = 'params',
) => SetMetadata(AUTH_METADATA.RESOURCE_OWNER, { key, source });
