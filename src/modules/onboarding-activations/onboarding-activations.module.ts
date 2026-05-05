import { forwardRef, Module } from '@nestjs/common';
import { MikroOrmModule } from '@mikro-orm/nestjs';

import { AuthModule } from '../auth/auth.module';
import { NotificationModule } from '../notification/notification.module';
import { UsersModule } from '../users/users.module';
import { OnboardingActivation } from './entities/onboarding-activation.entity';
import { OnboardingActivationsController } from './onboarding-activations.controller';
import { OnboardingActivationsService } from './onboarding-activations.service';

@Module({
  imports: [
    MikroOrmModule.forFeature([OnboardingActivation]),
    UsersModule,
    forwardRef(() => AuthModule),
    forwardRef(() => NotificationModule),
  ],
  controllers: [OnboardingActivationsController],
  providers: [OnboardingActivationsService],
  exports: [OnboardingActivationsService],
})
export class OnboardingActivationsModule {}
