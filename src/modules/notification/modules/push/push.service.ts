import * as webpush from 'web-push';
import { ConfigService } from '@nestjs/config';
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { PushSubscription as WebPushSubscription } from 'web-push';
import { PushSubscription } from './entities/push-subscription.entity';
import { AddSubscriptionParams, SendNotificationParams } from './interfaces';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { QUEUES_KEY } from 'src/common/constants';
import pLimit from 'p-limit';
import { Cron } from '@nestjs/schedule';
import { title } from 'process';

@Injectable()
export class PushService {
  constructor(
    private configService: ConfigService,
    @InjectModel(PushSubscription)
    private readonly pushSubscriptionModel: typeof PushSubscription,
    @InjectQueue(QUEUES_KEY.PUSH_NOTIFICATION_DAILY)
    private readonly pushQueue: Queue,
  ) {
    webpush.setVapidDetails(
      'mailto:you@example.com',
      this.configService.get('VAPID_PUBLIC_KEY') || '',
      this.configService.get('VAPID_PRIVATE_KEY') || '',
    );
  }

  async findSubscription(
    criteria: Partial<PushSubscription>,
  ): Promise<PushSubscription | null> {
    return this.pushSubscriptionModel.findOne({
      where: criteria,
    });
  }

  async addSubscription({
    subscription,
    userId,
  }: AddSubscriptionParams): Promise<void> {
    const existingSubscription = await this.findSubscription({
      endpoint: subscription.endpoint,
    });

    if (existingSubscription) {
      await this.updateSubscription(existingSubscription, subscription, userId);
    } else {
      await this.createSubscription(subscription, userId);
    }
  }

  async sendNotification({ subscription, payload }: SendNotificationParams) {
    const serializedPayload = JSON.stringify(payload);

    try {
      await webpush.sendNotification(
        {
          endpoint: subscription.endpoint,
          keys: JSON.parse(subscription.keys),
        },
        serializedPayload,
      );
    } catch (error) {
      this.handleNotificationError(error, subscription);
    }
  }

  async sendToAllSubscribers(
    payload: Record<string, string>,
    queueKey: (typeof QUEUES_KEY)[keyof typeof QUEUES_KEY],
  ): Promise<void> {
    const batchSize = 100;
    const concurrencyLimit = 10;
    const limit = pLimit(concurrencyLimit);
    let offset = 0;
    let totalProcessed = 0;

    while (true) {
      const subscriptions = await this.pushSubscriptionModel.findAll({
        offset,
        limit: batchSize,
        order: [['id', 'ASC']],
      });

      if (subscriptions.length === 0) {
        console.log('All subscriptions have been processed.');
        break;
      }

      const tasks = subscriptions.map((subscription) =>
        limit(async () => {
          try {
            await this.pushQueue.add(queueKey, {
              subscription,
              payload,
            });
          } catch (error) {
            console.error(
              `Failed to enqueue notification for subscription ${subscription.id}: ${error.message}`,
            );
          }
        }),
      );

      const results = await Promise.allSettled(tasks);

      const failedTasks = results.filter(
        (result) => result.status === 'rejected',
      );
      if (failedTasks.length > 0) {
        console.warn(
          `${failedTasks.length} tasks failed in this batch. Check logs for details.`,
        );
      }

      totalProcessed += subscriptions.length;
      offset += batchSize;

      console.log(`Processed ${totalProcessed} subscriptions so far.`);
    }
  }

  private async updateSubscription(
    existingSubscription: PushSubscription,
    subscription: WebPushSubscription,
    userId?: string,
  ): Promise<void> {
    await existingSubscription.update({
      keys: JSON.stringify(subscription.keys),
      userId,
    });
  }
  private async createSubscription(
    subscription: WebPushSubscription,
    userId?: string,
  ): Promise<void> {
    await this.pushSubscriptionModel.create({
      endpoint: subscription.endpoint,
      keys: JSON.stringify(subscription.keys),
      userId,
    });
  }

  private async handleNotificationError(
    error: any,
    subscription: PushSubscription,
  ): Promise<void> {
    if (error.statusCode === 410 || error.statusCode === 404) {
      console.warn(`Deleting invalid subscription: ${subscription.endpoint}`);
      await this.pushSubscriptionModel.destroy({
        where: { endpoint: subscription.endpoint },
      });
    } else {
      console.error(`Failed to send notification: ${error.message}`);
    }
  }

  @Cron('0 10 * * *')
  async sendDailyNotificationsAt10UTC(): Promise<void> {
    const payload = {
      title: 'Daily Reminder',
      body: 'Awareness starts with one small step.',
    };
    console.log('Starting daily push notifications at 10:00 UTC...');
    await this.sendToAllSubscribers(
      payload,
      QUEUES_KEY.PUSH_NOTIFICATION_DAILY,
    );
    console.log('Daily push notifications sent at 10:00 UTC.');
  }
}
