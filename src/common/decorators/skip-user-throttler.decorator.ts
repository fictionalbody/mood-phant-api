import { SKIP_THROTTLE_KEY } from '../guards/user-throttler.guard';
import { SetMetadata } from '@nestjs/common';

export const SkipUserThrottle = () => SetMetadata(SKIP_THROTTLE_KEY, true);
