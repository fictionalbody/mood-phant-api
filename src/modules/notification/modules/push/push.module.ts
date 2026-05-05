import { BullModule } from '@nestjs/bullmq';
import { forwardRef, Module } from '@nestjs/common';
import { PushController } from './push.controller';
import { PushDailyProcessor } from './push-daily.processor';
import { PushService } from './push.service';
import { PushSubscription } from './entities/push-subscription.entity';
import { QUEUES_KEY } from 'src/common/constants';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { SubscribersModule } from '../../../subscribers/subscribers.module';

@Module({
  imports: [
    forwardRef(() => SubscribersModule),
    MikroOrmModule.forFeature([PushSubscription]),
    BullModule.registerQueue({
      name: QUEUES_KEY.PUSH_NOTIFICATION_DAILY,
    }),
  ],
  providers: [PushService, PushDailyProcessor],
  controllers: [PushController],
})
export class PushModule {}
