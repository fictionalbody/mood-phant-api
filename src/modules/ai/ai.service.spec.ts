import { Test, TestingModule } from '@nestjs/testing';
import { Logger, ServiceUnavailableException } from '@nestjs/common';
import { AiService } from './ai.service';
import { AI_PROVIDER, IAiProvider } from './interfaces/ai-provider.interface';

const mockProvider: jest.Mocked<IAiProvider> = {
  generate: jest.fn(),
};

const VALID_AI_RESPONSE = {
  metrics: [
    {
      id: 'energy',
      label: 'Energy Level',
      value: 70,
      description: 'Your energy is fairly high.',
    },
    {
      id: 'clarity',
      label: 'Mental Clarity',
      value: 65,
      description: 'Your mental clarity is solid.',
    },
    {
      id: 'resilience',
      label: 'Resilience',
      value: 60,
      description: 'Your resilience holds up well.',
    },
    {
      id: 'balance',
      label: 'Life Balance',
      value: 55,
      description: 'Your balance is in a good zone.',
    },
  ],
  personalInsight: {
    description: 'You seem stressed at work but managing well overall.',
  },
  comparisonItems: [
    { label: 'Mood clarity', now: 'Foggy', goal: 'Crystal clear' },
    { label: 'Emotional balance', now: 'Up & down', goal: 'Steady' },
    { label: 'Self-awareness', now: 'Guessing', goal: 'Finally clicking' },
  ],
};

describe('AiService', () => {
  let service: AiService;

  beforeEach(async () => {
    jest.clearAllMocks();
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);

    const module: TestingModule = await Test.createTestingModule({
      providers: [AiService, { provide: AI_PROVIDER, useValue: mockProvider }],
    }).compile();

    service = module.get<AiService>(AiService);
  });

  describe('generateOnboardingFeedback', () => {
    it('returns full AI response including comparisonItems on successful generation', async () => {
      mockProvider.generate.mockResolvedValue(
        JSON.stringify(VALID_AI_RESPONSE),
      );

      const result = await service.generateOnboardingFeedback({
        mood: 'stressed',
        goal: 'relax',
      });

      expect(result.metrics).toHaveLength(4);
      expect(result.personalInsight.description).toBe(
        'You seem stressed at work but managing well overall.',
      );
      expect(result.comparisonItems).toHaveLength(3);
      expect(result.comparisonItems![0]).toEqual({
        label: 'Mood clarity',
        now: 'Foggy',
        goal: 'Crystal clear',
      });
    });

    it('passes concatenated answers as prompt to the provider', async () => {
      mockProvider.generate.mockResolvedValue(
        JSON.stringify(VALID_AI_RESPONSE),
      );

      await service.generateOnboardingFeedback({
        mood: 'happy',
        reasons: ['work', 'family'],
      });

      const calledPrompt: string = mockProvider.generate.mock.calls[0][0];
      expect(calledPrompt).toContain('mood: happy');
      expect(calledPrompt).toContain('reasons: work, family');
    });

    it('throws ServiceUnavailableException when AI returns malformed JSON', async () => {
      mockProvider.generate.mockResolvedValue('this is not json at all');

      await expect(
        service.generateOnboardingFeedback({ mood: 'sad' }),
      ).rejects.toThrow(ServiceUnavailableException);
    });

    it('throws ServiceUnavailableException when AI response is missing required metrics', async () => {
      mockProvider.generate.mockResolvedValue(JSON.stringify({ text: 'oops' }));

      await expect(
        service.generateOnboardingFeedback({ mood: 'sad' }),
      ).rejects.toThrow(ServiceUnavailableException);
    });

    it('throws ServiceUnavailableException when metrics array has wrong length', async () => {
      const badResponse = {
        ...VALID_AI_RESPONSE,
        metrics: VALID_AI_RESPONSE.metrics.slice(0, 2),
      };
      mockProvider.generate.mockResolvedValue(JSON.stringify(badResponse));

      await expect(
        service.generateOnboardingFeedback({ mood: 'sad' }),
      ).rejects.toThrow(ServiceUnavailableException);
    });

    it('throws ServiceUnavailableException when provider throws', async () => {
      mockProvider.generate.mockRejectedValue(new Error('Network error'));

      await expect(
        service.generateOnboardingFeedback({ mood: 'sad' }),
      ).rejects.toThrow(ServiceUnavailableException);
    });

    it('parses JSON wrapped in ```json``` code fences', async () => {
      const wrapped = `\`\`\`json\n${JSON.stringify(VALID_AI_RESPONSE)}\n\`\`\``;
      mockProvider.generate.mockResolvedValue(wrapped);

      const result = await service.generateOnboardingFeedback({
        goal: 'focus',
      });

      expect(result.metrics).toHaveLength(4);
      expect(result.comparisonItems).toHaveLength(3);
    });

    it('parses JSON wrapped in ``` fences without language tag', async () => {
      const wrapped = `\`\`\`\n${JSON.stringify(VALID_AI_RESPONSE)}\n\`\`\``;
      mockProvider.generate.mockResolvedValue(wrapped);

      const result = await service.generateOnboardingFeedback({
        goal: 'sleep',
      });

      expect(result.metrics).toHaveLength(4);
      expect(result.comparisonItems).toHaveLength(3);
    });

    it('logs an error and rethrows when provider throws', async () => {
      const loggerSpy = jest.spyOn(Logger.prototype, 'error');
      mockProvider.generate.mockRejectedValue(new Error('API timeout'));

      await expect(
        service.generateOnboardingFeedback({ mood: 'tired' }),
      ).rejects.toThrow();

      expect(loggerSpy).toHaveBeenCalledWith(
        'AI provider request failed',
        expect.any(Error),
      );
    });

    it('omits comparisonItems when AI does not include the field', async () => {
      const responseWithoutComparison = { ...VALID_AI_RESPONSE };
      delete (responseWithoutComparison as Partial<typeof VALID_AI_RESPONSE>)
        .comparisonItems;
      mockProvider.generate.mockResolvedValue(
        JSON.stringify(responseWithoutComparison),
      );

      const result = await service.generateOnboardingFeedback({ mood: 'calm' });

      expect(result.comparisonItems).toBeUndefined();
      expect(result.metrics).toHaveLength(4);
    });

    it('filters out malformed comparisonItems entries and keeps valid ones', async () => {
      const responseWithBadItems = {
        ...VALID_AI_RESPONSE,
        comparisonItems: [
          { label: 'Mood clarity', now: 'Foggy', goal: 'Crystal clear' },
          { label: 'Missing goal' },
          null,
          { label: 'Energy', now: 'Drained', goal: 'Energized' },
        ],
      };
      mockProvider.generate.mockResolvedValue(
        JSON.stringify(responseWithBadItems),
      );

      const result = await service.generateOnboardingFeedback({
        mood: 'tired',
      });

      expect(result.comparisonItems).toHaveLength(2);
      expect(result.comparisonItems![0].label).toBe('Mood clarity');
      expect(result.comparisonItems![1].label).toBe('Energy');
    });

    it('omits comparisonItems when all items are malformed', async () => {
      const responseWithAllBadItems = {
        ...VALID_AI_RESPONSE,
        comparisonItems: [{ label: 'Missing now and goal' }, null],
      };
      mockProvider.generate.mockResolvedValue(
        JSON.stringify(responseWithAllBadItems),
      );

      const result = await service.generateOnboardingFeedback({ mood: 'calm' });

      expect(result.comparisonItems).toBeUndefined();
    });
  });
});
