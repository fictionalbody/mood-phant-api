import { Processor, WorkerHost } from '@nestjs/bullmq';

import { Job } from 'bullmq';
import { PushService } from './push.service';
import { PushSubscription } from './entities/push-subscription.entity';
import { QUEUES_KEY } from 'src/common/constants';

@Processor(QUEUES_KEY.PUSH_NOTIFICATION_DAILY)
export class PushDailyProcessor extends WorkerHost {
  constructor(private readonly pushService: PushService) {
    super();
  }

  async process(
    job: Job<{
      subscription: PushSubscription;
      payload: Record<string, string>;
    }>,
  ): Promise<void> {
    const { subscription, payload } = job.data;
    try {
      await this.pushService.sendNotification({ subscription, payload });
    } catch (error) {
      console.error(`Failed to process job ${job.id}: ${error.message}`);
    }
  }
}
