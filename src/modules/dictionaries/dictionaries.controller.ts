import { ApiBearerAuth, ApiOkResponse, ApiOperation } from '@nestjs/swagger';
import { Controller, Get } from '@nestjs/common';

import { DictionaryDto } from './dto/dictionary.dto';
import { EmotionsService } from '../emotions/emotions.service';

@ApiBearerAuth()
@Controller('dictionaries')
export class DictionariesController {
  constructor(private readonly emotionsService: EmotionsService) {}

  @ApiOperation({ operationId: 'getEmotionsDict' })
  @ApiOkResponse({ type: [DictionaryDto] })
  @Get('emotions')
  findAll() {
    return this.emotionsService.getEmotionsDict();
  }
}
