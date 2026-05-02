import { Module } from '@nestjs/common';
import { MikroOrmModule } from '@mikro-orm/nestjs';

import { UsersModule } from '../users/users.module';
import { OnboardingActivation } from './entities/onboarding-activation.entity';
import { OnboardingActivationsController } from './onboarding-activations.controller';
import { OnboardingActivationsService } from './onboarding-activations.service';

@Module({
  imports: [MikroOrmModule.forFeature([OnboardingActivation]), UsersModule],
  controllers: [OnboardingActivationsController],
  providers: [OnboardingActivationsService],
  exports: [OnboardingActivationsService],
})
export class OnboardingActivationsModule {}
