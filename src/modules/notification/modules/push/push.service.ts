import * as webpush from 'web-push';

import { ConfigService } from '@nestjs/config';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@mikro-orm/nestjs';
import { EntityRepository, wrap } from '@mikro-orm/core';
import { EntityManager } from '@mikro-orm/postgresql';
import { PushSubscription as WebPushSubscription } from 'web-push';

import { PushSubscription } from './entities/push-subscription.entity';
import { AddSubscriptionParams, SendNotificationParams } from './interfaces';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { QUEUES_KEY } from 'src/common/constants';
import { Cron } from '@nestjs/schedule';

@Injectable()
export class PushService {
  constructor(
    private configService: ConfigService,
    @InjectRepository(PushSubscription)
    private readonly pushSubscriptionRepo: EntityRepository<PushSubscription>,
    private readonly em: EntityManager,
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
    return this.pushSubscriptionRepo.findOne(criteria as any);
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
    let offset = 0;
    let totalProcessed = 0;

    while (true) {
      const subscriptions = await this.pushSubscriptionRepo.find(
        {},
        { offset, limit: batchSize, orderBy: { id: 'ASC' } },
      );

      if (subscriptions.length === 0) {
        console.log('All subscriptions have been processed.');
        break;
      }

      for (let i = 0; i < subscriptions.length; i += concurrencyLimit) {
        const chunk = subscriptions.slice(i, i + concurrencyLimit);

        const results = await Promise.allSettled(
          chunk.map((subscription) =>
            this.pushQueue
              .add(queueKey, { subscription, payload })
              .catch((error) => {
                console.error(
                  `Failed to enqueue notification for subscription ${subscription.id}: ${error.message}`,
                );
              }),
          ),
        );

        const failedTasks = results.filter((r) => r.status === 'rejected');
        if (failedTasks.length > 0) {
          console.warn(
            `${failedTasks.length} tasks failed in this chunk. Check logs for details.`,
          );
        }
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
    wrap(existingSubscription).assign({
      keys: JSON.stringify(subscription.keys),
      user: userId,
    });
    await this.em.flush();
  }

  private async createSubscription(
    subscription: WebPushSubscription,
    userId?: string,
  ): Promise<void> {
    const entity = this.pushSubscriptionRepo.create({
      endpoint: subscription.endpoint,
      keys: JSON.stringify(subscription.keys),
      user: userId,
    });
    await this.em.flush();
  }

  private async handleNotificationError(
    error: any,
    subscription: PushSubscription,
  ): Promise<void> {
    if (error.statusCode === 410 || error.statusCode === 404) {
      console.warn(`Deleting invalid subscription: ${subscription.endpoint}`);
      await this.em.nativeDelete(PushSubscription, {
        endpoint: subscription.endpoint,
      });
    } else {
      console.error(`Failed to send notification: ${error.message}`);
    }
  }

  @Cron('0 10 * * *', {
    name: 'dayly-push-notification',
  })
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
