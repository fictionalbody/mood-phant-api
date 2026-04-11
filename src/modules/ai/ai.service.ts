import { Inject, Injectable, Logger } from '@nestjs/common';
import { AI_PROVIDER, IAiProvider } from './interfaces/ai-provider.interface';
import { AiResponseDto } from './dto/ai-response.dto';
import { ONBOARDING_FEEDBACK_SYSTEM_PROMPT } from './prompts/onboarding-feedback.prompt';

const FALLBACK_RESPONSE: AiResponseDto = {
  metrics: [
    { id: 'energy', label: 'Energy Level', value: 50, description: 'Your energy levels appear moderate.' },
    { id: 'clarity', label: 'Mental Clarity', value: 50, description: 'Your mental clarity seems balanced.' },
    { id: 'resilience', label: 'Resilience', value: 50, description: 'Your resilience is at a steady baseline.' },
    { id: 'balance', label: 'Life Balance', value: 50, description: 'Your life balance is in a neutral zone.' },
  ],
  personalInsight: {
    description: 'Your answers suggest a balanced mental state. Continue tracking your mood daily to reveal deeper patterns over time.',
  },
};

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);

  constructor(@Inject(AI_PROVIDER) private readonly provider: IAiProvider) {}

  async generateOnboardingFeedback(
    answers: Record<string, string | string[]>,
  ): Promise<AiResponseDto> {
    try {
      const prompt = this.buildAnswersPrompt(answers);
      const raw = await this.provider.generate(prompt, ONBOARDING_FEEDBACK_SYSTEM_PROMPT);
      return this.parseJsonResponse(raw);
    } catch (err) {
      this.logger.error('AI feedback generation failed', err);
      return FALLBACK_RESPONSE;
    }
  }

  private buildAnswersPrompt(answers: Record<string, string | string[]>): string {
    const lines = Object.entries(answers)
      .map(([key, val]) => `${key}: ${Array.isArray(val) ? val.join(', ') : val}`)
      .join('\n');
    return `User onboarding answers:\n${lines}`;
  }

  private parseJsonResponse(raw: string): AiResponseDto {
    try {
      const json = raw.replace(/```json\n?|\n?```/g, '').trim();
      const parsed = JSON.parse(json);
      if (
        Array.isArray(parsed.metrics) &&
        parsed.metrics.length === 4 &&
        parsed.personalInsight &&
        typeof parsed.personalInsight.description === 'string'
      ) {
        return parsed as AiResponseDto;
      }
    } catch {
      // malformed — fallback below
    }
    return FALLBACK_RESPONSE;
  }
}
