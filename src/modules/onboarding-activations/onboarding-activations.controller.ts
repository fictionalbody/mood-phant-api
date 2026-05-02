import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import {
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';

import { Public } from 'src/common/decorators/public.decorator';
import { SkipUserThrottle } from 'src/common/decorators/skip-user-throttler.decorator';
import { OnboardingActivationsService } from './onboarding-activations.service';
import { CreateOnboardingActivationDto } from './dto/create-onboarding-activation.dto';
import { OnboardingActivationResponseDto } from './dto/onboarding-activation-response.dto';

@ApiTags('Onboarding Activations')
@Controller('onboarding-activations')
export class OnboardingActivationsController {
  constructor(
    private readonly onboardingActivationsService: OnboardingActivationsService,
  ) {}

  @Public()
  @SkipUserThrottle()
  @ApiOperation({ operationId: 'createOnboardingActivation' })
  @ApiCreatedResponse({ type: OnboardingActivationResponseDto })
  @Post()
  create(
    @Body() dto: CreateOnboardingActivationDto,
  ): Promise<OnboardingActivationResponseDto> {
    return this.onboardingActivationsService.create(dto);
  }

  @Public()
  @SkipUserThrottle()
  @ApiOperation({ operationId: 'getOnboardingActivationStatus' })
  @ApiOkResponse({ type: OnboardingActivationResponseDto })
  @Get(':id')
  findStatus(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<OnboardingActivationResponseDto> {
    return this.onboardingActivationsService.findStatus(id);
  }
}
