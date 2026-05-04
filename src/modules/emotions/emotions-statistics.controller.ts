import { Controller, Get, Query, Req, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiExtraModels,
  ApiOkResponse,
  ApiOperation,
} from '@nestjs/swagger';
import { HttpRequest } from 'src/common/interfaces';
import { EmotionsService } from './emotions.service';
import { FrequentEmotionDto, FrequentEmotionsQueryDto } from './dto';

import { ActiveSubscriptionGuard } from '../subscribers/guards/active-subscription.guard';

@ApiBearerAuth()
@UseGuards(ActiveSubscriptionGuard)
@Controller('emotions/statistics')
export class EmotionStatisticsController {
  constructor(private readonly emotionsService: EmotionsService) {}
  @ApiExtraModels(FrequentEmotionsQueryDto)
  @ApiOperation({ operationId: 'getFrequentEmotions' })
  @ApiOkResponse({ type: [FrequentEmotionDto] })
  @Get('frequent')
  async getFrequentEmotions(
    @Req() { user }: HttpRequest,
    @Query() query: FrequentEmotionsQueryDto,
  ) {
    return this.emotionsService.getFrequentUserEmotions({
      userId: user.id,
      from: query.from,
      to: query.to,
      limit: query.limit,
    });
  }
}
