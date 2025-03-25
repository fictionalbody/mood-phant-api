import { SetMetadata } from '@nestjs/common';
import { AUTH_METADATA } from '../constants/auth-metadata.const';

export const Public = () => SetMetadata(AUTH_METADATA.IS_PUBLIC, true);
