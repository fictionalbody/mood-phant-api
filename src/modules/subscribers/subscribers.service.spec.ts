import type { EntityManager, EntityRepository } from '@mikro-orm/postgresql';
import type { Paddle } from '@paddle/paddle-node-sdk';
import { EventName } from '@paddle/paddle-node-sdk';
import { ForbiddenException } from '@nestjs/common';

import { PRODUCT_ACCESS_GRANT_STATUSES } from './constants/subscription-product-access.constants';
import { SubscribersService } from './subscribers.service';
import { Subscriber } from './entities/subscriber.entity';
import { UsersService } from '../users/users.service';
import { OnboardingActivationsService } from '../onboarding-activations/onboarding-activations.service';

const mockSubscriberRepo = {
  create: jest.fn(),
  findOne: jest.fn(),
};

const mockEm = {
  flush: jest.fn(),
};

const mockUsersService = {
  findOne: jest.fn(),
  update: jest.fn(),
};

const mockOnboardingActivationsService = {
  markPaidFromSubscription: jest.fn(),
  trySendAndMarkActivationEmail: jest.fn(),
};

const mockPaddle = {} as Paddle;

const buildSubscriptionCreatedEvent = (
  overrides: Record<string, unknown> = {},
) => ({
  eventType: EventName.SubscriptionCreated,
  data: {
    id: 'sub-1',
    customerId: 'cus-1',
    status: 'active',
    customData: null,
    ...overrides,
  },
});

const buildSubscriptionUpdatedEvent = (status = 'canceled') => ({
  eventType: EventName.SubscriptionUpdated,
  data: { id: 'sub-1', status },
});

const buildSubscriptionCanceledEvent = () => ({
  eventType: EventName.SubscriptionCanceled,
  data: { id: 'sub-1', status: 'canceled' },
});

describe('SubscribersService', () => {
  let service: SubscribersService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new SubscribersService(
      mockSubscriberRepo as unknown as EntityRepository<Subscriber>,
      mockEm as unknown as EntityManager,
      mockUsersService as unknown as UsersService,
      mockOnboardingActivationsService as unknown as OnboardingActivationsService,
      mockPaddle,
    );
  });

  describe('processWebhookEvent', () => {
    it('handles subscription.created events', async () => {
      const event = buildSubscriptionCreatedEvent();
      mockSubscriberRepo.findOne.mockResolvedValue(null);
      mockOnboardingActivationsService.markPaidFromSubscription.mockResolvedValue(
        null,
      );

      await expect(service.processWebhookEvent(event as any)).resolves.toBeUndefined();
    });

    it('handles subscription.updated events', async () => {
      const event = buildSubscriptionUpdatedEvent('paused');
      const subscriber = { status: 'active' };
      mockSubscriberRepo.findOne.mockResolvedValue(subscriber);
      mockEm.flush.mockResolvedValue(undefined);

      await service.processWebhookEvent(event as any);

      expect(subscriber.status).toBe('paused');
      expect(mockEm.flush).toHaveBeenCalled();
    });

    it('handles subscription.canceled events', async () => {
      const event = buildSubscriptionCanceledEvent();
      const subscriber = { status: 'active', user: 'user-1' };
      mockSubscriberRepo.findOne.mockResolvedValue(subscriber);
      mockUsersService.findOne.mockResolvedValue({ id: 'user-1' });
      mockEm.flush.mockResolvedValue(undefined);

      await service.processWebhookEvent(event as any);

      expect(subscriber.status).toBe('canceled');
      expect(mockEm.flush).toHaveBeenCalled();
    });

    it('logs unhandled events without throwing', async () => {
      const event = { eventType: 'transaction.created', data: {} };

      await expect(service.processWebhookEvent(event as any)).resolves.toBeUndefined();
    });
  });

  describe('subscription.created — status gate', () => {
    it('ignores subscription with non-active status (e.g. paused)', async () => {
      const event = buildSubscriptionCreatedEvent({ status: 'paused' });

      await service.processWebhookEvent(event as any);

      expect(mockSubscriberRepo.findOne).not.toHaveBeenCalled();
      expect(mockOnboardingActivationsService.markPaidFromSubscription).not.toHaveBeenCalled();
    });

    it('processes subscription with trialing status', async () => {
      const event = buildSubscriptionCreatedEvent({
        status: 'trialing',
        customData: { activationId: 'act-1' },
      });
      mockSubscriberRepo.findOne.mockResolvedValue(null);
      mockOnboardingActivationsService.markPaidFromSubscription.mockResolvedValue(
        null,
      );

      await service.processWebhookEvent(event as any);

      expect(mockOnboardingActivationsService.markPaidFromSubscription).toHaveBeenCalledWith(
        'act-1',
      );
    });
  });

  describe('subscription.created — idempotency', () => {
    it('skips creating a duplicate subscriber when one already exists', async () => {
      const event = buildSubscriptionCreatedEvent({
        customData: { activationId: 'act-1' },
      });
      mockSubscriberRepo.findOne.mockResolvedValue({ id: 'existing-sub' });

      await service.processWebhookEvent(event as any);

      expect(mockOnboardingActivationsService.markPaidFromSubscription).not.toHaveBeenCalled();
      expect(mockEm.flush).not.toHaveBeenCalled();
    });
  });

  describe('subscription.created — correlation routing', () => {
    it('routes to onboarding path when only activationId is present', async () => {
      const event = buildSubscriptionCreatedEvent({
        customData: { activationId: 'act-1' },
      });
      mockSubscriberRepo.findOne.mockResolvedValue(null);
      const user = { id: 'user-1' };
      mockOnboardingActivationsService.markPaidFromSubscription.mockResolvedValue(
        { user, isNewUser: true },
      );
      mockEm.flush.mockResolvedValue(undefined);
      mockOnboardingActivationsService.trySendAndMarkActivationEmail.mockResolvedValue(
        undefined,
      );

      await service.processWebhookEvent(event as any);

      expect(mockOnboardingActivationsService.markPaidFromSubscription).toHaveBeenCalledWith(
        'act-1',
      );
      expect(mockSubscriberRepo.create).toHaveBeenCalled();
      expect(mockEm.flush).toHaveBeenCalled();
      expect(mockOnboardingActivationsService.trySendAndMarkActivationEmail).toHaveBeenCalledWith(
        'act-1',
      );
    });

    it('skips sending activation email when isNewUser is false', async () => {
      const event = buildSubscriptionCreatedEvent({
        customData: { activationId: 'act-1' },
      });
      mockSubscriberRepo.findOne.mockResolvedValue(null);
      const user = { id: 'user-1' };
      mockOnboardingActivationsService.markPaidFromSubscription.mockResolvedValue(
        { user, isNewUser: false },
      );
      mockEm.flush.mockResolvedValue(undefined);

      await service.processWebhookEvent(event as any);

      expect(mockOnboardingActivationsService.trySendAndMarkActivationEmail).not.toHaveBeenCalled();
    });

    it('skips creating subscriber when markPaidFromSubscription returns null', async () => {
      const event = buildSubscriptionCreatedEvent({
        customData: { activationId: 'act-1' },
      });
      mockSubscriberRepo.findOne.mockResolvedValue(null);
      mockOnboardingActivationsService.markPaidFromSubscription.mockResolvedValue(
        null,
      );

      await service.processWebhookEvent(event as any);

      expect(mockSubscriberRepo.create).not.toHaveBeenCalled();
      expect(mockEm.flush).not.toHaveBeenCalled();
    });

    it('routes to authenticated path when only userId is present', async () => {
      const event = buildSubscriptionCreatedEvent({
        customData: { userId: 'user-99' },
      });
      mockSubscriberRepo.findOne.mockResolvedValue(null);
      mockUsersService.findOne.mockResolvedValue({ id: 'user-99' });
      mockUsersService.update.mockResolvedValue(undefined);
      mockEm.flush.mockResolvedValue(undefined);

      await service.processWebhookEvent(event as any);

      expect(mockUsersService.findOne).toHaveBeenCalledWith('user-99');
      expect(mockSubscriberRepo.create).toHaveBeenCalled();
      expect(mockUsersService.update).toHaveBeenCalledWith(
        'user-99',
        expect.objectContaining({ role: expect.any(String) }),
      );
      expect(mockEm.flush).toHaveBeenCalled();
    });

    it('skips when userId is present but user is not found', async () => {
      const event = buildSubscriptionCreatedEvent({
        customData: { userId: 'ghost-user' },
      });
      mockSubscriberRepo.findOne.mockResolvedValue(null);
      mockUsersService.findOne.mockResolvedValue(null);

      await service.processWebhookEvent(event as any);

      expect(mockSubscriberRepo.create).not.toHaveBeenCalled();
      expect(mockEm.flush).not.toHaveBeenCalled();
    });

    it('skips and logs when both activationId and userId are present (ambiguous)', async () => {
      const event = buildSubscriptionCreatedEvent({
        customData: { activationId: 'act-1', userId: 'user-1' },
      });
      mockSubscriberRepo.findOne.mockResolvedValue(null);

      await service.processWebhookEvent(event as any);

      expect(mockOnboardingActivationsService.markPaidFromSubscription).not.toHaveBeenCalled();
      expect(mockUsersService.findOne).not.toHaveBeenCalled();
      expect(mockSubscriberRepo.create).not.toHaveBeenCalled();
    });

    it('skips and logs when neither activationId nor userId is present (missing)', async () => {
      const event = buildSubscriptionCreatedEvent({ customData: null });
      mockSubscriberRepo.findOne.mockResolvedValue(null);

      await service.processWebhookEvent(event as any);

      expect(mockOnboardingActivationsService.markPaidFromSubscription).not.toHaveBeenCalled();
      expect(mockUsersService.findOne).not.toHaveBeenCalled();
      expect(mockSubscriberRepo.create).not.toHaveBeenCalled();
    });

    it('ignores customData with empty string activationId', async () => {
      const event = buildSubscriptionCreatedEvent({
        customData: { activationId: '   ', userId: '' },
      });
      mockSubscriberRepo.findOne.mockResolvedValue(null);

      await service.processWebhookEvent(event as any);

      expect(mockOnboardingActivationsService.markPaidFromSubscription).not.toHaveBeenCalled();
      expect(mockUsersService.findOne).not.toHaveBeenCalled();
      expect(mockSubscriberRepo.create).not.toHaveBeenCalled();
    });
  });

  describe('subscription.updated', () => {
    it('updates subscriber status', async () => {
      const event = buildSubscriptionUpdatedEvent('past_due');
      const subscriber = { status: 'active' };
      mockSubscriberRepo.findOne.mockResolvedValue(subscriber);
      mockEm.flush.mockResolvedValue(undefined);

      await service.processWebhookEvent(event as any);

      expect(subscriber.status).toBe('past_due');
      expect(mockEm.flush).toHaveBeenCalled();
    });

    it('does nothing when subscriber is not found', async () => {
      const event = buildSubscriptionUpdatedEvent('past_due');
      mockSubscriberRepo.findOne.mockResolvedValue(null);

      await service.processWebhookEvent(event as any);

      expect(mockEm.flush).not.toHaveBeenCalled();
    });
  });

  describe('subscription.canceled', () => {
    it('sets subscriber status to canceled and downgrades user role', async () => {
      const event = buildSubscriptionCanceledEvent();
      const subscriber = { status: 'active', user: 'user-1' };
      mockSubscriberRepo.findOne.mockResolvedValue(subscriber);
      mockUsersService.findOne.mockResolvedValue({ id: 'user-1' });
      mockUsersService.update.mockResolvedValue(undefined);
      mockEm.flush.mockResolvedValue(undefined);

      await service.processWebhookEvent(event as any);

      expect(subscriber.status).toBe('canceled');
      expect(mockUsersService.update).toHaveBeenCalledWith(
        'user-1',
        expect.objectContaining({ role: expect.any(String) }),
      );
      expect(mockEm.flush).toHaveBeenCalled();
    });

    it('still flushes when user is not found', async () => {
      const event = buildSubscriptionCanceledEvent();
      const subscriber = { status: 'active', user: 'ghost-user' };
      mockSubscriberRepo.findOne.mockResolvedValue(subscriber);
      mockUsersService.findOne.mockResolvedValue(null);
      mockEm.flush.mockResolvedValue(undefined);

      await service.processWebhookEvent(event as any);

      expect(subscriber.status).toBe('canceled');
      expect(mockUsersService.update).not.toHaveBeenCalled();
      expect(mockEm.flush).toHaveBeenCalled();
    });

    it('does nothing when subscriber is not found', async () => {
      const event = buildSubscriptionCanceledEvent();
      mockSubscriberRepo.findOne.mockResolvedValue(null);

      await service.processWebhookEvent(event as any);

      expect(mockEm.flush).not.toHaveBeenCalled();
    });
  });

  describe('ensureProductAccess', () => {
    it('allows when subscriber is active', async () => {
      mockSubscriberRepo.findOne.mockResolvedValue({
        paddleSubscriptionId: 'sub-x',
      });
      await expect(service.ensureProductAccess('user-1')).resolves.toBeUndefined();

      expect(mockSubscriberRepo.findOne).toHaveBeenCalledWith({
        user: 'user-1',
        status: { $in: [...PRODUCT_ACCESS_GRANT_STATUSES] },
      });
    });

    it('allows when subscriber is trialing', async () => {
      mockSubscriberRepo.findOne.mockResolvedValue({});
      await expect(service.ensureProductAccess('user-1')).resolves.toBeUndefined();
    });

    it('throws when no granting subscription exists', async () => {
      mockSubscriberRepo.findOne.mockResolvedValue(null);

      await expect(service.ensureProductAccess('user-1')).rejects.toBeInstanceOf(
        ForbiddenException,
      );
    });
  });
});
