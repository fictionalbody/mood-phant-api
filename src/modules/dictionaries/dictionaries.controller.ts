import { ApiBearerAuth, ApiOkResponse, ApiOperation } from '@nestjs/swagger';
import { Controller, Get, UseGuards } from '@nestjs/common';

import { DictionaryDto } from './dto/dictionary.dto';
import { EmotionsService } from '../emotions/emotions.service';
import { FeelingsService } from '../feelings/feelings.service';
import { ActiveSubscriptionGuard } from '../subscribers/guards/active-subscription.guard';

@ApiBearerAuth()
@UseGuards(ActiveSubscriptionGuard)
@Controller('dictionaries')
export class DictionariesController {
  constructor(
    private readonly emotionsService: EmotionsService,
    private readonly feelingsService: FeelingsService,
  ) {}

  @ApiOperation({ operationId: 'getEmotionsDict' })
  @ApiOkResponse({ type: [DictionaryDto] })
  @Get('emotions')
  findAllEmotionsDict() {
    return this.emotionsService.getEmotionsDict();
  }

  @ApiOperation({ operationId: 'getFeelingsDict' })
  @ApiOkResponse({ type: [DictionaryDto] })
  @Get('feelings')
  findAllFeelsDict() {
    return this.feelingsService.getFeelingsDict();
  }
}
