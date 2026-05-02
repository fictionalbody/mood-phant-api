import { Test, TestingModule } from '@nestjs/testing';

import { OnboardingActivationsController } from './onboarding-activations.controller';
import { OnboardingActivationsService } from './onboarding-activations.service';
import { OnboardingActivationStatus } from './interfaces/onboarding-activation-status.interface';
import { OnboardingActivationResponseDto } from './dto/onboarding-activation-response.dto';

const mockService = {
  create: jest.fn(),
  findStatus: jest.fn(),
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
});
