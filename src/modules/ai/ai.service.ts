import {
  Inject,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { AI_PROVIDER, IAiProvider } from './interfaces/ai-provider.interface';
import { AiResponseDto, ComparisonItemDto } from './dto/ai-response.dto';
import { ONBOARDING_FEEDBACK_SYSTEM_PROMPT } from './prompts/onboarding-feedback.prompt';

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);

  constructor(@Inject(AI_PROVIDER) private readonly provider: IAiProvider) {}

  async generateOnboardingFeedback(
    answers: Record<string, string | string[]>,
  ): Promise<AiResponseDto> {
    const prompt = this.buildAnswersPrompt(answers);

    let raw: string;
    try {
      raw = await this.provider.generate(
        prompt,
        ONBOARDING_FEEDBACK_SYSTEM_PROMPT,
      );
    } catch (err) {
      this.logger.error('AI provider request failed', err);
      throw new ServiceUnavailableException('AI provider unavailable');
    }

    return this.parseJsonResponse(raw);
  }

  private buildAnswersPrompt(
    answers: Record<string, string | string[]>,
  ): string {
    const lines = Object.entries(answers)
      .map(
        ([key, val]) => `${key}: ${Array.isArray(val) ? val.join(', ') : val}`,
      )
      .join('\n');
    return `User onboarding answers:\n${lines}`;
  }

  private parseJsonResponse(raw: string): AiResponseDto {
    let parsed: Record<string, unknown>;

    try {
      const json = raw.replace(/```json\n?|\n?```/g, '').trim();
      parsed = JSON.parse(json);
    } catch {
      this.logger.error('AI response is not valid JSON', {
        preview: raw.slice(0, 200),
      });
      throw new ServiceUnavailableException('AI response validation failed');
    }

    if (
      !Array.isArray(parsed.metrics) ||
      parsed.metrics.length !== 4 ||
      !parsed.personalInsight ||
      typeof (parsed.personalInsight as Record<string, unknown>).description !==
        'string'
    ) {
      this.logger.error('AI response missing required fields', {
        preview: raw.slice(0, 200),
      });
      throw new ServiceUnavailableException('AI response validation failed');
    }

    const result: AiResponseDto = {
      metrics: parsed.metrics as AiResponseDto['metrics'],
      personalInsight:
        parsed.personalInsight as AiResponseDto['personalInsight'],
    };

    if (
      Array.isArray(parsed.comparisonItems) &&
      parsed.comparisonItems.length > 0
    ) {
      const validItems = (parsed.comparisonItems as unknown[]).filter(
        (item): item is ComparisonItemDto =>
          item !== null &&
          typeof item === 'object' &&
          typeof (item as Record<string, unknown>).label === 'string' &&
          typeof (item as Record<string, unknown>).now === 'string' &&
          typeof (item as Record<string, unknown>).goal === 'string',
      );
      if (validItems.length > 0) {
        result.comparisonItems = validItems;
      }
    }

    return result;
  }
}
