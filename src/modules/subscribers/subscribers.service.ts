import { Inject, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@mikro-orm/nestjs';
import { EntityManager, EntityRepository } from '@mikro-orm/postgresql';
import {
  Paddle,
  EventName,
  EventEntity,
  SubscriptionCreatedNotification,
  SubscriptionNotification,
} from '@paddle/paddle-node-sdk';

import { Subscriber } from './entities/subscriber.entity';
import { UsersService } from '../users/users.service';
import { PADDLE_CLIENT } from './paddle.provider';
import { ROLES } from 'src/configs/roles.config';
import { AUTH_PROVIDERS } from 'src/common/constants';

@Injectable()
export class SubscribersService {
  private readonly logger = new Logger(SubscribersService.name);

  constructor(
    @InjectRepository(Subscriber)
    private readonly subscriberRepo: EntityRepository<Subscriber>,
    private readonly em: EntityManager,
    private readonly usersService: UsersService,
    @Inject(PADDLE_CLIENT) private readonly paddle: Paddle,
  ) {}

  async getMySubscriber(userId: string) {
    return this.subscriberRepo.findOne({
      user: userId,
      status: { $in: ['active', 'trialing'] },
    });
  }

  async getManageUrl(userId: string) {
    const subscriber = await this.subscriberRepo.findOne({ user: userId });
    if (!subscriber) {
      throw new NotFoundException('No subscription found');
    }

    const portalSession = await this.paddle.customerPortalSessions.create(
      subscriber.paddleCustomerId,
      [subscriber.paddleSubscriptionId],
    );

    return { url: portalSession.urls.general.overview };
  }

  async processWebhookEvent(eventData: EventEntity): Promise<void> {
    switch (eventData.eventType) {
      case EventName.SubscriptionCreated:
        await this.handleSubscriptionCreated(eventData.data);
        break;
      case EventName.SubscriptionUpdated:
        await this.handleSubscriptionUpdated(eventData.data);
        break;
      case EventName.SubscriptionCanceled:
        await this.handleSubscriptionCanceled(eventData.data);
        break;
      default:
        this.logger.log(`Unhandled event: ${eventData.eventType}`);
    }
  }

  private async handleSubscriptionCreated(
    data: SubscriptionCreatedNotification,
  ) {
    const email: string | undefined =
      typeof data.customData?.['email'] === 'string'
        ? data.customData['email']
        : undefined;
    if (!email) {
      this.logger.warn('No email in customData, skipping');
      return;
    }

    const existing = await this.subscriberRepo.findOne({
      paddleSubscriptionId: data.id,
    });
    if (existing) return;

    let user = await this.usersService.findByEmail(email);

    if (!user) {
      user = await this.usersService.createUser({
        email,
        firstName: '',
        lastName: '',
        role: ROLES.USER_PREMIUM,
        provider: AUTH_PROVIDERS.LOCAL,
      });
    } else {
      await this.usersService.update(user.id, { role: ROLES.USER_PREMIUM });
    }

    this.subscriberRepo.create({
      user: user.id,
      paddleSubscriptionId: data.id,
      paddleCustomerId: data.customerId,
      status: data.status,
    });

    await this.em.flush();

    this.logger.log(`Subscriber created for ${email}`);
  }

  private async handleSubscriptionUpdated(data: SubscriptionNotification) {
    const subscriber = await this.subscriberRepo.findOne({
      paddleSubscriptionId: data.id,
    });
    if (!subscriber) return;

    subscriber.status = data.status;
    await this.em.flush();

    this.logger.log(`Subscriber ${data.id} updated to ${data.status}`);
  }

  private async handleSubscriptionCanceled(data: SubscriptionNotification) {
    const subscriber = await this.subscriberRepo.findOne({
      paddleSubscriptionId: data.id,
    });
    if (!subscriber) return;

    subscriber.status = 'canceled';

    const user = await this.usersService.findOne(
      typeof subscriber.user === 'string'
        ? subscriber.user
        : subscriber.user.id,
    );
    if (user) {
      await this.usersService.update(user.id, { role: ROLES.USER });
    }

    await this.em.flush();

    this.logger.log(`Subscriber ${data.id} canceled`);
  }
}
