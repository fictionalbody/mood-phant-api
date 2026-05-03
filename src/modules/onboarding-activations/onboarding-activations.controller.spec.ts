import { Test, TestingModule } from '@nestjs/testing';

import { OnboardingActivationsController } from './onboarding-activations.controller';
import { OnboardingActivationsService } from './onboarding-activations.service';
import { OnboardingActivationStatus } from './interfaces/onboarding-activation-status.interface';
import { OnboardingActivationResponseDto } from './dto/onboarding-activation-response.dto';

const mockService = {
  create: jest.fn(),
  findStatus: jest.fn(),
  createAuthSession: jest.fn(),
};

const buildResponse = (
  overrides: Partial<OnboardingActivationResponseDto> = {},
): OnboardingActivationResponseDto => ({
  activationId: 'uuid-1',
  email: 'user@example.com',
  status: OnboardingActivationStatus.CREATED,
  createdAt: new Date(),
  updatedAt: new Date(),
  ...overrides,
});

const buildMockResponse = () => {
  const res: any = {
    cookie: jest.fn(),
    status: jest.fn().mockReturnThis(),
    json: jest.fn(),
  };
  return res;
};

describe('OnboardingActivationsController', () => {
  let controller: OnboardingActivationsController;

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [OnboardingActivationsController],
      providers: [
        { provide: OnboardingActivationsService, useValue: mockService },
      ],
    }).compile();

    controller = module.get<OnboardingActivationsController>(
      OnboardingActivationsController,
    );
  });

  describe('create', () => {
    it('delegates to service and returns response with activationId', async () => {
      const dto = {
        email: 'user@example.com',
        onboardingChoices: { goal: 'sleep better' },
      };
      const response = buildResponse({ activationId: 'uuid-1' });
      mockService.create.mockResolvedValue(response);

      const result = await controller.create(dto);

      expect(mockService.create).toHaveBeenCalledWith(dto);
      expect(result.activationId).toBe('uuid-1');
      expect(result).not.toHaveProperty('onboardingChoices');
    });
  });

  describe('findStatus', () => {
    it('delegates to service and returns response with activationId, omits snapshot', async () => {
      const response = buildResponse({
        activationId: 'uuid-2',
        status: OnboardingActivationStatus.PAID,
      });
      mockService.findStatus.mockResolvedValue(response);

      const result = await controller.findStatus('uuid-2');

      expect(mockService.findStatus).toHaveBeenCalledWith('uuid-2');
      expect(result.activationId).toBe('uuid-2');
      expect(result.status).toBe(OnboardingActivationStatus.PAID);
      expect(result).not.toHaveProperty('onboardingChoices');
    });
  });

  describe('createAuthSession', () => {
    it('sets refresh token cookie and returns 201 with access_token', async () => {
      mockService.createAuthSession.mockResolvedValue({
        access_token: 'at-xxx',
        refresh_token: 'rt-xxx',
      });
      const res = buildMockResponse();

      await controller.createAuthSession('uuid-1', res);

      expect(mockService.createAuthSession).toHaveBeenCalledWith('uuid-1');
      expect(res.cookie).toHaveBeenCalledWith(
        expect.any(String),
        'rt-xxx',
        expect.objectContaining({ httpOnly: true }),
      );
      expect(res.status).toHaveBeenCalledWith(201);
      expect(res.json).toHaveBeenCalledWith({ access_token: 'at-xxx' });
    });

    it('propagates service exceptions without swallowing them', async () => {
      mockService.createAuthSession.mockRejectedValue(
        new Error('Activation not found'),
      );
      const res = buildMockResponse();

      await expect(
        controller.createAuthSession('uuid-1', res),
      ).rejects.toThrow('Activation not found');
    });
  });
});
