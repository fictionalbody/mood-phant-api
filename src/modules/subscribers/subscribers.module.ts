import { forwardRef, Module } from '@nestjs/common';
import { MikroOrmModule } from '@mikro-orm/nestjs';

import { OnboardingActivationsModule } from '../onboarding-activations/onboarding-activations.module';
import { UsersModule } from '../users/users.module';
import { Subscriber } from './entities/subscriber.entity';
import { ActiveSubscriptionGuard } from './guards/active-subscription.guard';
import { SubscribersController } from './subscribers.controller';
import { SubscribersService } from './subscribers.service';
import { PaddleProvider } from './paddle.provider';

/** Paddle webhooks, customer subscription state, and opt-in `ActiveSubscriptionGuard` for product APIs. */
@Module({
  imports: [
    MikroOrmModule.forFeature([Subscriber]),
    forwardRef(() => UsersModule),
    forwardRef(() => OnboardingActivationsModule),
  ],
  controllers: [SubscribersController],
  providers: [SubscribersService, PaddleProvider, ActiveSubscriptionGuard],
  exports: [SubscribersService, ActiveSubscriptionGuard],
})
export class SubscribersModule {}
