import {
  ForbiddenException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@mikro-orm/nestjs';
import { EntityManager, EntityRepository } from '@mikro-orm/postgresql';
import {
  Paddle,
  EventName,
  EventEntity,
  SubscriptionCreatedNotification,
  SubscriptionNotification,
} from '@paddle/paddle-node-sdk';

import {
  PRODUCT_ACCESS_GRANT_STATUSES,
  isProductAccessGrantStatus,
  subscriptionInactiveForbiddenBody,
} from './constants/subscription-product-access.constants';
import { Subscriber } from './entities/subscriber.entity';
import { UsersService } from '../users/users.service';
import { OnboardingActivationsService } from '../onboarding-activations/onboarding-activations.service';
import { PADDLE_CLIENT } from './paddle.provider';
import { ROLES } from 'src/configs/roles.config';

enum SubscriptionStatus {
  CANCELED = 'canceled',
}

enum PaddleCustomDataKey {
  ACTIVATION_ID = 'activationId',
  USER_ID = 'userId',
}

enum SubscriptionCorrelationType {
  ONBOARDING = 'onboarding',
  AUTHENTICATED = 'authenticated',
  MISSING = 'missing',
  AMBIGUOUS = 'ambiguous',
}

type SubscriptionCorrelation =
  | { type: SubscriptionCorrelationType.ONBOARDING; value: string }
  | { type: SubscriptionCorrelationType.AUTHENTICATED; value: string }
  | { type: SubscriptionCorrelationType.MISSING }
  | { type: SubscriptionCorrelationType.AMBIGUOUS };

type CorrelationHandler = (
  data: SubscriptionCreatedNotification,
  correlation: SubscriptionCorrelation,
) => void | Promise<void>;

type SubscriptionCreatedEvent = Extract<
  EventEntity,
  { eventType: EventName.SubscriptionCreated }
>;
type SubscriptionUpdatedEvent = Extract<
  EventEntity,
  { eventType: EventName.SubscriptionUpdated }
>;
type SubscriptionCanceledEvent = Extract<
  EventEntity,
  { eventType: EventName.SubscriptionCanceled }
>;

@Injectable()
export class SubscribersService {
  private readonly logger = new Logger(SubscribersService.name);

  constructor(
    @InjectRepository(Subscriber)
    private readonly subscriberRepo: EntityRepository<Subscriber>,
    private readonly em: EntityManager,
    private readonly usersService: UsersService,
    private readonly onboardingActivationsService: OnboardingActivationsService,
    @Inject(PADDLE_CLIENT) private readonly paddle: Paddle,
  ) {}

  /**
   * Subscriber row if the user has any subscription currently granting product API access.
   * Uses persisted `subscriber.status`; not JWT claims.
   */
  async getMySubscriber(userId: string) {
    return this.subscriberRepo.findOne({
      user: userId,
      status: {
        $in: [...PRODUCT_ACCESS_GRANT_STATUSES],
      },
    });
  }

  /**
   * Ensures the user may call opt-in-protected **product** routes (moods, journals, etc.).
   * Throws `ForbiddenException` with `{ message, code }` produced by `subscriptionInactiveForbiddenBody()`.
   */
  async ensureProductAccess(userId: string): Promise<void> {
    const subscriber = await this.getMySubscriber(userId);
    if (!subscriber) {
      throw new ForbiddenException(subscriptionInactiveForbiddenBody());
    }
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
    const handled = await this.tryHandleWebhookEvent(eventData);
    if (!handled) {
      this.logger.log(`Unhandled event: ${eventData.eventType}`);
    }
  }

  private async handleSubscriptionCreated(
    data: SubscriptionCreatedNotification,
  ): Promise<void> {
    if (!this.grantsProductAccess(data.status)) {
      this.logger.log(
        `Ignoring subscription.created with non-active status ${data.status} (subscriptionId=${data.id})`,
      );
      return;
    }

    const existing = await this.subscriberRepo.findOne({
      paddleSubscriptionId: data.id,
    });
    if (existing) return;

    const correlation = this.getSubscriptionCorrelation(data);
    const handler = this.subscriptionCorrelationHandlers[correlation.type];

    await handler(data, correlation);
  }

  private async tryHandleWebhookEvent(
    eventData: EventEntity,
  ): Promise<boolean> {
    if (this.isSubscriptionCreatedEvent(eventData)) {
      await this.handleSubscriptionCreated(eventData.data);
      return true;
    }

    if (this.isSubscriptionUpdatedEvent(eventData)) {
      await this.handleSubscriptionUpdated(eventData.data);
      return true;
    }

    if (this.isSubscriptionCanceledEvent(eventData)) {
      await this.handleSubscriptionCanceled(eventData.data);
      return true;
    }

    return false;
  }

  private isSubscriptionCreatedEvent(
    eventData: EventEntity,
  ): eventData is SubscriptionCreatedEvent {
    return eventData.eventType === EventName.SubscriptionCreated;
  }

  private isSubscriptionUpdatedEvent(
    eventData: EventEntity,
  ): eventData is SubscriptionUpdatedEvent {
    return eventData.eventType === EventName.SubscriptionUpdated;
  }

  private isSubscriptionCanceledEvent(
    eventData: EventEntity,
  ): eventData is SubscriptionCanceledEvent {
    return eventData.eventType === EventName.SubscriptionCanceled;
  }

  private readonly subscriptionCorrelationHandlers: Record<
    SubscriptionCorrelationType,
    CorrelationHandler
  > = {
    [SubscriptionCorrelationType.ONBOARDING]: async (data, correlation) => {
      await this.processOnboardingSubscription(
        data,
        this.requireCorrelationValue(correlation),
      );
    },
    [SubscriptionCorrelationType.AUTHENTICATED]: async (data, correlation) => {
      await this.processTrustedAuthenticatedSubscription(
        data,
        this.requireCorrelationValue(correlation),
      );
    },
    [SubscriptionCorrelationType.AMBIGUOUS]: (data) => {
      this.logger.warn(
        `Webhook has both activationId and userId — ambiguous, skipping for manual reconciliation (subscriptionId=${data.id})`,
      );
    },
    [SubscriptionCorrelationType.MISSING]: (data) => {
      this.logger.warn(
        `Webhook has neither activationId nor userId — skipping for manual reconciliation (subscriptionId=${data.id})`,
      );
    },
  };

  private requireCorrelationValue(
    correlation: SubscriptionCorrelation,
  ): string {
    if ('value' in correlation) return correlation.value;
    throw new Error(`Correlation ${correlation.type} has no value`);
  }

  private grantsProductAccess(status: string): boolean {
    return isProductAccessGrantStatus(status);
  }

  private getSubscriptionCorrelation(
    data: SubscriptionCreatedNotification,
  ): SubscriptionCorrelation {
    const activationId = this.getCustomDataString(
      data,
      PaddleCustomDataKey.ACTIVATION_ID,
    );
    const userId = this.getCustomDataString(data, PaddleCustomDataKey.USER_ID);

    if (activationId && userId) {
      return { type: SubscriptionCorrelationType.AMBIGUOUS };
    }
    if (activationId) {
      return {
        type: SubscriptionCorrelationType.ONBOARDING,
        value: activationId,
      };
    }
    if (userId) {
      return { type: SubscriptionCorrelationType.AUTHENTICATED, value: userId };
    }
    return { type: SubscriptionCorrelationType.MISSING };
  }

  private getCustomDataString(
    data: SubscriptionCreatedNotification,
    key: PaddleCustomDataKey,
  ): string | undefined {
    const customData: unknown = data.customData;
    if (!this.isRecord(customData)) return undefined;

    const value = customData[key];
    return typeof value === 'string' && value.trim() ? value : undefined;
  }

  private isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null;
  }

  private async processOnboardingSubscription(
    data: SubscriptionCreatedNotification,
    activationId: string,
  ): Promise<void> {
    const result =
      await this.onboardingActivationsService.markPaidFromSubscription(
        activationId,
      );

    if (!result) return;

    this.createSubscriberForUser(result.user.id, data);
    await this.em.flush();

    if (result.isNewUser) {
      await this.onboardingActivationsService.trySendAndMarkActivationEmail(
        activationId,
      );
    }

    this.logger.log(
      `Paid onboarding subscriber created for activation ${activationId}`,
    );
  }

  private async processTrustedAuthenticatedSubscription(
    data: SubscriptionCreatedNotification,
    userId: string,
  ): Promise<void> {
    // Trusted means server-owned checkout metadata; current frontend checkout must
    // preserve this invariant before this path is considered secure end-to-end.
    const user = await this.usersService.findOne(userId);
    if (!user) {
      this.logger.warn(
        `Webhook userId=${userId} not found — skipping for manual reconciliation (subscriptionId=${data.id})`,
      );
      return;
    }

    this.createSubscriberForUser(user.id, data);

    await this.usersService.update(user.id, { role: ROLES.USER_PREMIUM });
    await this.em.flush();

    this.logger.log(
      `Authenticated subscriber created for userId=${userId} (subscriptionId=${data.id})`,
    );
  }

  private createSubscriberForUser(
    userId: string,
    data: SubscriptionCreatedNotification,
  ): void {
    this.subscriberRepo.create({
      user: userId,
      paddleSubscriptionId: data.id,
      paddleCustomerId: data.customerId,
      status: data.status,
    });
  }

  private async handleSubscriptionUpdated(
    data: SubscriptionNotification,
  ): Promise<void> {
    const subscriber = await this.subscriberRepo.findOne({
      paddleSubscriptionId: data.id,
    });
    if (!subscriber) return;

    subscriber.status = data.status;
    await this.em.flush();

    this.logger.log(`Subscriber ${data.id} updated to ${data.status}`);
  }

  private async handleSubscriptionCanceled(
    data: SubscriptionNotification,
  ): Promise<void> {
    const subscriber = await this.subscriberRepo.findOne({
      paddleSubscriptionId: data.id,
    });
    if (!subscriber) return;

    subscriber.status = SubscriptionStatus.CANCELED;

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
