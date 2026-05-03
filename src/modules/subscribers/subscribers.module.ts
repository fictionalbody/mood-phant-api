import { Module } from '@nestjs/common';
import { MikroOrmModule } from '@mikro-orm/nestjs';

import { OnboardingActivationsModule } from '../onboarding-activations/onboarding-activations.module';
import { UsersModule } from '../users/users.module';
import { Subscriber } from './entities/subscriber.entity';
import { SubscribersController } from './subscribers.controller';
import { SubscribersService } from './subscribers.service';
import { PaddleProvider } from './paddle.provider';

@Module({
  imports: [
    MikroOrmModule.forFeature([Subscriber]),
    UsersModule,
    OnboardingActivationsModule,
  ],
  controllers: [SubscribersController],
  providers: [SubscribersService, PaddleProvider],
  exports: [SubscribersService],
})
export class SubscribersModule {}
