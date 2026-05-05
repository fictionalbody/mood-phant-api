import {
  BadRequestException,
  ConflictException,
  GoneException,
  NotFoundException,
} from '@nestjs/common';
import type { EntityRepository } from '@mikro-orm/core';
import { UniqueConstraintViolationException } from '@mikro-orm/core';
import type { EntityManager } from '@mikro-orm/postgresql';

import { OnboardingActivationsService } from './onboarding-activations.service';
import { OnboardingActivation } from './entities/onboarding-activation.entity';
import { OnboardingActivationStatus } from './interfaces/onboarding-activation-status.interface';
import { OnboardingActivationResponseDto } from './dto/onboarding-activation-response.dto';
import { UsersService } from '../users/users.service';
import { AuthService } from '../auth/auth.service';
import { EmailService } from '../notification/email.service';

const mockRepo = {
  create: jest.fn(),
  findOne: jest.fn(),
};

const mockFlush = jest.fn();
const mockTransactional = jest.fn(
  async (cb: (tem: EntityManager) => Promise<unknown>) => {
    const tem = {
      getRepository: () => mockRepo,
      flush: mockFlush,
    };
    return cb(tem as unknown as EntityManager);
  },
);

const mockEm = {
  flush: mockFlush,
  transactional: mockTransactional,
};

const mockUsersService = {
  findByEmail: jest.fn(),
  createUser: jest.fn(),
};

const mockAuthService = {
  issueTokens: jest.fn(),
};

const mockEmailService = {
  sendSubscriptionActivatedEmail: jest.fn(),
};

const buildActivation = (
  overrides: Partial<OnboardingActivation> = {},
): OnboardingActivation => {
  const now = new Date();
  return {
    id: 'uuid-1',
    email: 'user@example.com',
    status: OnboardingActivationStatus.CREATED,
    onboardingChoices: {},
    createdAt: now,
    updatedAt: now,
    ...overrides,
  } as OnboardingActivation;
};

describe('OnboardingActivationsService', () => {
  let service: OnboardingActivationsService;

  beforeEach(() => {
    jest.clearAllMocks();
    mockTransactional.mockImplementation(
      async (cb: (tem: EntityManager) => Promise<unknown>) => {
        const tem = {
          getRepository: () => mockRepo,
          flush: mockFlush,
        };
        return cb(tem as unknown as EntityManager);
      },
    );
    service = new OnboardingActivationsService(
      mockRepo as unknown as EntityRepository<OnboardingActivation>,
      mockEm as unknown as EntityManager,
      mockUsersService as unknown as UsersService,
      mockAuthService as unknown as AuthService,
      mockEmailService as unknown as EmailService,
    );
  });

  describe('create', () => {
    it('normalizes email and delegates mapping to DTO factory', async () => {
      mockUsersService.findByEmail.mockResolvedValue(null);
      mockRepo.findOne.mockResolvedValue(null);

      const now = new Date();
      const activation: Partial<OnboardingActivation> = {
        id: 'uuid-1',
        email: 'user@example.com',
        status: OnboardingActivationStatus.CREATED,
        onboardingChoices: { goal: 'reduce stress' },
        createdAt: now,
        updatedAt: now,
      };
      mockRepo.create.mockReturnValue(activation);
      mockFlush.mockResolvedValue(undefined);

      const fromEntitySpy = jest
        .spyOn(OnboardingActivationResponseDto, 'fromEntity')
        .mockReturnValue(
          Object.assign(new OnboardingActivationResponseDto(), {
            activationId: 'uuid-1',
            email: 'user@example.com',
            status: OnboardingActivationStatus.CREATED,
            createdAt: now,
            updatedAt: now,
          }),
        );

      const result = await service.create({
        email: '  USER@Example.COM  ',
        onboardingChoices: { goal: 'reduce stress' },
      });

      expect(mockUsersService.findByEmail).toHaveBeenCalledWith(
        'user@example.com',
      );
      expect(mockRepo.findOne).toHaveBeenCalledWith({
        email: 'user@example.com',
      });
      expect(mockRepo.create).toHaveBeenCalledWith(
        expect.objectContaining({ email: 'user@example.com' }),
      );
      expect(mockTransactional).toHaveBeenCalledTimes(1);
      expect(fromEntitySpy).toHaveBeenCalledWith(activation);
      expect(result.activationId).toBe('uuid-1');

      fromEntitySpy.mockRestore();
    });

    it('updates onboardingChoices when a CREATED activation already exists for the email', async () => {
      mockUsersService.findByEmail.mockResolvedValue(null);

      const now = new Date();
      const existing = buildActivation({
        id: 'same-uuid',
        email: 'user@example.com',
        status: OnboardingActivationStatus.CREATED,
        onboardingChoices: { goal: 'old' },
        createdAt: now,
        updatedAt: now,
      });
      mockRepo.findOne.mockResolvedValue(existing);
      mockFlush.mockResolvedValue(undefined);

      const fromEntitySpy = jest
        .spyOn(OnboardingActivationResponseDto, 'fromEntity')
        .mockReturnValue(
          Object.assign(new OnboardingActivationResponseDto(), {
            activationId: 'same-uuid',
            email: 'user@example.com',
            status: OnboardingActivationStatus.CREATED,
            createdAt: now,
            updatedAt: now,
          }),
        );

      await service.create({
        email: 'user@example.com',
        onboardingChoices: { goal: 'new goal' },
      });

      expect(mockRepo.create).not.toHaveBeenCalled();
      expect(existing.onboardingChoices).toEqual({ goal: 'new goal' });
      expect(mockFlush).toHaveBeenCalled();
      expect(mockTransactional).toHaveBeenCalledTimes(1);

      fromEntitySpy.mockRestore();
    });

    it('throws ConflictException with activation_not_mutable when activation is not CREATED', async () => {
      mockUsersService.findByEmail.mockResolvedValue(null);
      const existing = buildActivation({
        status: OnboardingActivationStatus.PAID,
      });
      mockRepo.findOne.mockResolvedValue(existing);

      const call = () =>
        service.create({
          email: 'user@example.com',
          onboardingChoices: {},
        });

      await expect(call()).rejects.toThrow(ConflictException);
      await expect(call()).rejects.toMatchObject({
        response: { code: 'activation_not_mutable' },
      });
      expect(mockRepo.create).not.toHaveBeenCalled();
    });

    it('retries with update when first flush hits unique constraint (concurrent inserts)', async () => {
      mockUsersService.findByEmail.mockResolvedValue(null);
      const now = new Date();
      const winner = buildActivation({
        id: 'winner-uuid',
        email: 'race@example.com',
        status: OnboardingActivationStatus.CREATED,
        onboardingChoices: { from: 'other' },
        createdAt: now,
        updatedAt: now,
      });

      mockRepo.findOne
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce(winner);
      mockRepo.create.mockReturnValue(
        buildActivation({ id: 'loser', email: 'race@example.com' }),
      );
      mockFlush
        .mockRejectedValueOnce(
          new UniqueConstraintViolationException(new Error('23505')),
        )
        .mockResolvedValue(undefined);

      const fromEntitySpy = jest
        .spyOn(OnboardingActivationResponseDto, 'fromEntity')
        .mockReturnValue(
          Object.assign(new OnboardingActivationResponseDto(), {
            activationId: 'winner-uuid',
            email: 'race@example.com',
            status: OnboardingActivationStatus.CREATED,
            createdAt: now,
            updatedAt: now,
          }),
        );

      await service.create({
        email: 'race@example.com',
        onboardingChoices: { from: 'retry' },
      });

      expect(mockTransactional).toHaveBeenCalledTimes(2);
      expect(winner.onboardingChoices).toEqual({ from: 'retry' });
      expect(mockFlush).toHaveBeenCalledTimes(2);

      fromEntitySpy.mockRestore();
    });

    it('propagates non-unique flush errors without a retry transaction', async () => {
      mockUsersService.findByEmail.mockResolvedValue(null);
      mockRepo.findOne.mockResolvedValue(null);
      mockRepo.create.mockReturnValue(buildActivation({ id: 'new' }));
      mockFlush.mockRejectedValue(new Error('connection reset'));

      await expect(
        service.create({
          email: 'user@example.com',
          onboardingChoices: {},
        }),
      ).rejects.toThrow('connection reset');

      expect(mockTransactional).toHaveBeenCalledTimes(1);
    });

    it('throws ConflictException with email_already_exists code when user exists', async () => {
      mockUsersService.findByEmail.mockResolvedValue({ id: 'existing-user' });

      const call = () =>
        service.create({
          email: 'existing@example.com',
          onboardingChoices: {},
        });

      await expect(call()).rejects.toThrow(ConflictException);
      await expect(call()).rejects.toMatchObject({
        response: { code: 'email_already_exists' },
      });
    });
  });

  describe('findStatus', () => {
    it('delegates mapping to DTO factory and result excludes onboardingChoices', async () => {
      const now = new Date();
      const activation: Partial<OnboardingActivation> = {
        id: 'uuid-2',
        email: 'test@example.com',
        status: OnboardingActivationStatus.PAID,
        onboardingChoices: { secret: 'should not be exposed' },
        paidAt: now,
        createdAt: now,
        updatedAt: now,
      };
      mockRepo.findOne.mockResolvedValue(activation);

      const fromEntitySpy = jest
        .spyOn(OnboardingActivationResponseDto, 'fromEntity')
        .mockReturnValue(
          Object.assign(new OnboardingActivationResponseDto(), {
            activationId: 'uuid-2',
            email: 'test@example.com',
            status: OnboardingActivationStatus.PAID,
            createdAt: now,
            updatedAt: now,
          }),
        );

      const result = await service.findStatus('uuid-2');

      expect(fromEntitySpy).toHaveBeenCalledWith(activation);
      expect(result.activationId).toBe('uuid-2');
      expect(result.status).toBe(OnboardingActivationStatus.PAID);
      expect(result).not.toHaveProperty('onboardingChoices');

      fromEntitySpy.mockRestore();
    });

    it('throws NotFoundException when activation is not found', async () => {
      mockRepo.findOne.mockResolvedValue(null);

      await expect(service.findStatus('non-existent-uuid')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('markPaidFromSubscription', () => {
    it('returns null when activation is not found', async () => {
      mockRepo.findOne.mockResolvedValue(null);

      const result = await service.markPaidFromSubscription('unknown-id');

      expect(result).toBeNull();
    });

    it('returns existing user idempotently when activation is already PAID and linked', async () => {
      const user = { id: 'user-1', email: 'paid@example.com' };
      const activation = buildActivation({
        status: OnboardingActivationStatus.PAID,
        user: user as any,
      });
      mockRepo.findOne.mockResolvedValue(activation);

      const result = await service.markPaidFromSubscription('uuid-1');

      expect(result).toEqual({ user, isNewUser: false });
      expect(mockUsersService.createUser).not.toHaveBeenCalled();
      expect(mockFlush).not.toHaveBeenCalled();
    });

    it('returns null when activation status is not CREATED (e.g. SUPERSEDED)', async () => {
      const activation = buildActivation({
        status: OnboardingActivationStatus.SUPERSEDED,
      });
      mockRepo.findOne.mockResolvedValue(activation);

      const result = await service.markPaidFromSubscription('uuid-1');

      expect(result).toBeNull();
      expect(mockUsersService.createUser).not.toHaveBeenCalled();
    });

    it('returns null when email already has a registered account', async () => {
      const activation = buildActivation({
        status: OnboardingActivationStatus.CREATED,
        email: 'taken@example.com',
      });
      mockRepo.findOne.mockResolvedValue(activation);
      mockUsersService.findByEmail.mockResolvedValue({ id: 'other-user' });

      const result = await service.markPaidFromSubscription('uuid-1');

      expect(result).toBeNull();
      expect(mockUsersService.createUser).not.toHaveBeenCalled();
    });

    it('creates user, marks activation paid, flushes, and returns isNewUser=true', async () => {
      const activation = buildActivation({
        status: OnboardingActivationStatus.CREATED,
        email: 'new@example.com',
      });
      const createdUser = { id: 'new-user', email: 'new@example.com' };
      mockRepo.findOne.mockResolvedValue(activation);
      mockUsersService.findByEmail.mockResolvedValue(null);
      mockUsersService.createUser.mockResolvedValue(createdUser);
      mockFlush.mockResolvedValue(undefined);

      const result = await service.markPaidFromSubscription('uuid-1');

      expect(mockUsersService.createUser).toHaveBeenCalledWith(
        expect.objectContaining({ email: 'new@example.com' }),
      );
      expect(activation.status).toBe(OnboardingActivationStatus.PAID);
      expect(activation.user).toBe(createdUser);
      expect(activation.paidAt).toBeInstanceOf(Date);
      expect(mockFlush).toHaveBeenCalled();
      expect(result).toEqual({ user: createdUser, isNewUser: true });
    });
  });

  describe('trySendAndMarkActivationEmail', () => {
    it('does nothing when activation is not found', async () => {
      mockRepo.findOne.mockResolvedValue(null);

      await service.trySendAndMarkActivationEmail('uuid-x');

      expect(
        mockEmailService.sendSubscriptionActivatedEmail,
      ).not.toHaveBeenCalled();
    });

    it('does nothing when activation already has accessEmailSentAt', async () => {
      const activation = buildActivation({
        accessEmailSentAt: new Date(),
      });
      mockRepo.findOne.mockResolvedValue(activation);

      await service.trySendAndMarkActivationEmail('uuid-1');

      expect(
        mockEmailService.sendSubscriptionActivatedEmail,
      ).not.toHaveBeenCalled();
    });

    it('sends activation email and records timestamp on success', async () => {
      const activation = buildActivation({ accessEmailSentAt: undefined });
      mockRepo.findOne.mockResolvedValue(activation);
      mockEmailService.sendSubscriptionActivatedEmail.mockResolvedValue(
        undefined,
      );
      mockFlush.mockResolvedValue(undefined);

      await service.trySendAndMarkActivationEmail('uuid-1');

      expect(
        mockEmailService.sendSubscriptionActivatedEmail,
      ).toHaveBeenCalledWith(activation.email);
      expect(activation.accessEmailSentAt).toBeInstanceOf(Date);
      expect(mockFlush).toHaveBeenCalled();
    });

    it('swallows email send errors without rethrowing', async () => {
      const activation = buildActivation({ accessEmailSentAt: undefined });
      mockRepo.findOne.mockResolvedValue(activation);
      mockEmailService.sendSubscriptionActivatedEmail.mockRejectedValue(
        new Error('SMTP failure'),
      );

      await expect(
        service.trySendAndMarkActivationEmail('uuid-1'),
      ).resolves.toBeUndefined();
      expect(activation.accessEmailSentAt).toBeUndefined();
    });
  });

  describe('createAuthSession', () => {
    it('throws NotFoundException when activation is not found', async () => {
      mockRepo.findOne.mockResolvedValue(null);

      await expect(service.createAuthSession('uuid-x')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('throws ConflictException with activation_already_claimed when already CLAIMED', async () => {
      const activation = buildActivation({
        status: OnboardingActivationStatus.CLAIMED,
        user: { id: 'user-1' } as any,
        paidAt: new Date(),
      });
      mockRepo.findOne.mockResolvedValue(activation);

      await expect(service.createAuthSession('uuid-1')).rejects.toThrow(
        ConflictException,
      );
      await expect(service.createAuthSession('uuid-1')).rejects.toMatchObject({
        response: { code: 'activation_already_claimed' },
      });
    });

    it('throws BadRequestException with activation_not_paid when status is CREATED', async () => {
      const activation = buildActivation({
        status: OnboardingActivationStatus.CREATED,
      });
      mockRepo.findOne.mockResolvedValue(activation);

      await expect(service.createAuthSession('uuid-1')).rejects.toThrow(
        BadRequestException,
      );
      await expect(service.createAuthSession('uuid-1')).rejects.toMatchObject({
        response: { code: 'activation_not_paid' },
      });
    });

    it('throws BadRequestException with activation_no_user when PAID but no user linked', async () => {
      const activation = buildActivation({
        status: OnboardingActivationStatus.PAID,
        user: undefined,
        paidAt: new Date(),
      });
      mockRepo.findOne.mockResolvedValue(activation);

      await expect(service.createAuthSession('uuid-1')).rejects.toMatchObject({
        response: { code: 'activation_no_user' },
      });
    });

    it('throws BadRequestException with activation_no_paid_at when PAID but missing paidAt', async () => {
      const activation = buildActivation({
        status: OnboardingActivationStatus.PAID,
        user: { id: 'user-1' } as any,
        paidAt: undefined,
      });
      mockRepo.findOne.mockResolvedValue(activation);

      await expect(service.createAuthSession('uuid-1')).rejects.toMatchObject({
        response: { code: 'activation_no_paid_at' },
      });
    });

    it('throws GoneException with activation_expired when paidAt is more than 1 day ago', async () => {
      const twoDaysAgo = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000);
      const activation = buildActivation({
        status: OnboardingActivationStatus.PAID,
        user: { id: 'user-1' } as any,
        paidAt: twoDaysAgo,
      });
      mockRepo.findOne.mockResolvedValue(activation);

      await expect(service.createAuthSession('uuid-1')).rejects.toThrow(
        GoneException,
      );
      await expect(service.createAuthSession('uuid-1')).rejects.toMatchObject({
        response: { code: 'activation_expired' },
      });
    });

    it('issues tokens, marks activation CLAIMED, flushes, and returns tokens', async () => {
      const user = {
        id: 'user-1',
        email: 'user@example.com',
        firstName: 'Test',
        lastName: 'User',
        role: 'user_premium',
        provider: 'local',
        providerId: null,
      };
      const activation = buildActivation({
        status: OnboardingActivationStatus.PAID,
        user: user as any,
        paidAt: new Date(),
      });
      mockRepo.findOne.mockResolvedValue(activation);
      mockAuthService.issueTokens.mockResolvedValue({
        access_token: 'at-xxx',
        refresh_token: 'rt-xxx',
      });
      mockFlush.mockResolvedValue(undefined);

      const tokens = await service.createAuthSession('uuid-1');

      expect(mockAuthService.issueTokens).toHaveBeenCalledWith(
        expect.objectContaining({ id: 'user-1', email: 'user@example.com' }),
      );
      expect(activation.status).toBe(OnboardingActivationStatus.CLAIMED);
      expect(activation.claimedAt).toBeInstanceOf(Date);
      expect(mockFlush).toHaveBeenCalled();
      expect(tokens).toEqual({
        access_token: 'at-xxx',
        refresh_token: 'rt-xxx',
      });
    });
  });
});
