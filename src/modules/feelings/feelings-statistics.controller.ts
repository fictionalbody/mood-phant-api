import { Controller, Get, Query, Req, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiExtraModels,
  ApiOkResponse,
  ApiOperation,
} from '@nestjs/swagger';
import { HttpRequest } from 'src/common/interfaces';
import { FeelingsService } from './feelings.service';
import { BestWorstFeelingsDto, BestWorstFeelingsQueryDto } from './dto';
import { ActiveSubscriptionGuard } from '../subscribers/guards/active-subscription.guard';

@ApiBearerAuth()
@UseGuards(ActiveSubscriptionGuard)
@Controller('feelings/statistics')
export class FeelingsStatisticsController {
  constructor(private readonly feelingsService: FeelingsService) {}

  @ApiExtraModels(BestWorstFeelingsQueryDto)
  @ApiOperation({ operationId: 'getBestWorstFeelings' })
  @ApiOkResponse({ type: BestWorstFeelingsDto })
  @Get('best-worst')
  async getBestWorstFeelings(
    @Req() { user }: HttpRequest,
    @Query() query: BestWorstFeelingsQueryDto,
  ) {
    return this.feelingsService.getBestWorstUserFeelings({
      userId: user.id,
      from: query.from,
      to: query.to,
    });
  }
}
