import { Inject, Injectable, Logger } from '@nestjs/common';
import { AI_PROVIDER, IAiProvider } from './interfaces/ai-provider.interface';
import { AiResponseDto } from './dto/ai-response.dto';
import { ONBOARDING_FEEDBACK_SYSTEM_PROMPT } from './prompts/onboarding-feedback.prompt';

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
      return { title: '', description: '' };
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
      if (typeof parsed.title === 'string' && typeof parsed.description === 'string') {
        return parsed as AiResponseDto;
      }
    } catch {
      // malformed — fallback below
    }
    return { title: '', description: '' };
  }
}
