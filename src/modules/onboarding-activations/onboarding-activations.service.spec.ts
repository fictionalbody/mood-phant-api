import { ConflictException, NotFoundException } from '@nestjs/common';
import type { EntityRepository } from '@mikro-orm/core';
import type { EntityManager } from '@mikro-orm/postgresql';

import { OnboardingActivationsService } from './onboarding-activations.service';
import { OnboardingActivation } from './entities/onboarding-activation.entity';
import { OnboardingActivationStatus } from './interfaces/onboarding-activation-status.interface';
import { OnboardingActivationResponseDto } from './dto/onboarding-activation-response.dto';
import { UsersService } from '../users/users.service';

const mockRepo = {
  create: jest.fn(),
  findOne: jest.fn(),
};

const mockEm = {
  flush: jest.fn(),
};

const mockUsersService = {
  findByEmail: jest.fn(),
};

describe('OnboardingActivationsService', () => {
  let service: OnboardingActivationsService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new OnboardingActivationsService(
      mockRepo as unknown as EntityRepository<OnboardingActivation>,
      mockEm as unknown as EntityManager,
      mockUsersService as unknown as UsersService,
    );
  });

  describe('create', () => {
    it('normalizes email and delegates mapping to DTO factory', async () => {
      mockUsersService.findByEmail.mockResolvedValue(null);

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
      mockEm.flush.mockResolvedValue(undefined);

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
      expect(mockRepo.create).toHaveBeenCalledWith(
        expect.objectContaining({ email: 'user@example.com' }),
      );
      expect(fromEntitySpy).toHaveBeenCalledWith(activation);
      expect(result.activationId).toBe('uuid-1');

      fromEntitySpy.mockRestore();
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
});
