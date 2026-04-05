import { Controller, Post, Body } from '@nestjs/common';
import { ApiOperation, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Public } from 'src/common/decorators';
import { AiService } from './ai.service';
import { GenerateOnboardingFeedbackDto } from './dto/generate-onboarding-feedback.dto';
import { AiResponseDto } from './dto/ai-response.dto';

@ApiTags('AI')
@Public()
@Throttle({ ai: { ttl: 60_000, limit: 5 } })
@Controller('ai')
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @ApiOperation({ operationId: 'generateOnboardingFeedback' })
  @ApiOkResponse({ type: AiResponseDto })
  @Post('onboarding-feedback')
  generateOnboardingFeedback(
    @Body() { answers }: GenerateOnboardingFeedbackDto,
  ): Promise<AiResponseDto> {
    return this.aiService.generateOnboardingFeedback(answers);
  }
}
