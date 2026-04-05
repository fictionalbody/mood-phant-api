import { Test, TestingModule } from '@nestjs/testing';
import { Logger } from '@nestjs/common';
import { AiService } from './ai.service';
import { AI_PROVIDER, IAiProvider } from './interfaces/ai-provider.interface';

const mockProvider: jest.Mocked<IAiProvider> = {
  generate: jest.fn(),
};

describe('AiService', () => {
  let service: AiService;

  beforeEach(async () => {
    jest.clearAllMocks();
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AiService,
        { provide: AI_PROVIDER, useValue: mockProvider },
      ],
    }).compile();

    service = module.get<AiService>(AiService);
  });

  describe('generateOnboardingFeedback', () => {
    it('returns { title, description } on successful generation', async () => {
      mockProvider.generate.mockResolvedValue(
        JSON.stringify({ title: 'A calm mind ahead', description: 'You seem stressed at work.' }),
      );

      const result = await service.generateOnboardingFeedback({ mood: 'stressed', goal: 'relax' });

      expect(result).toEqual({ title: 'A calm mind ahead', description: 'You seem stressed at work.' });
    });

    it('passes concatenated answers as prompt to the provider', async () => {
      mockProvider.generate.mockResolvedValue(
        JSON.stringify({ title: 'Title', description: 'Desc' }),
      );

      await service.generateOnboardingFeedback({ mood: 'happy', reasons: ['work', 'family'] });

      const calledPrompt: string = mockProvider.generate.mock.calls[0][0];
      expect(calledPrompt).toContain('mood: happy');
      expect(calledPrompt).toContain('reasons: work, family');
    });

    it('returns fallback { title: "", description: "" } when AI returns malformed JSON', async () => {
      mockProvider.generate.mockResolvedValue('this is not json at all');

      const result = await service.generateOnboardingFeedback({ mood: 'sad' });

      expect(result).toEqual({ title: '', description: '' });
    });

    it('returns fallback when AI returns JSON missing required fields', async () => {
      mockProvider.generate.mockResolvedValue(JSON.stringify({ text: 'oops' }));

      const result = await service.generateOnboardingFeedback({ mood: 'sad' });

      expect(result).toEqual({ title: '', description: '' });
    });

    it('returns fallback and does NOT throw when provider throws', async () => {
      mockProvider.generate.mockRejectedValue(new Error('Network error'));

      await expect(
        service.generateOnboardingFeedback({ mood: 'sad' }),
      ).resolves.toEqual({ title: '', description: '' });
    });

    it('parses JSON wrapped in ```json``` code fences', async () => {
      const wrapped = '```json\n{"title": "Keep going strong", "description": "Your journey starts now."}\n```';
      mockProvider.generate.mockResolvedValue(wrapped);

      const result = await service.generateOnboardingFeedback({ goal: 'focus' });

      expect(result).toEqual({ title: 'Keep going strong', description: 'Your journey starts now.' });
    });

    it('parses JSON wrapped in ``` fences without language tag', async () => {
      const wrapped = '```\n{"title": "Step by step", "description": "Consistency is key."}\n```';
      mockProvider.generate.mockResolvedValue(wrapped);

      const result = await service.generateOnboardingFeedback({ goal: 'sleep' });

      expect(result).toEqual({ title: 'Step by step', description: 'Consistency is key.' });
    });

    it('logs an error when provider throws', async () => {
      const loggerSpy = jest.spyOn(Logger.prototype, 'error');
      mockProvider.generate.mockRejectedValue(new Error('API timeout'));

      await service.generateOnboardingFeedback({ mood: 'tired' });

      expect(loggerSpy).toHaveBeenCalledWith(
        'AI feedback generation failed',
        expect.any(Error),
      );
    });
  });
});
