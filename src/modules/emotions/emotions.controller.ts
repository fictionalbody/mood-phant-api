import { Controller, Get, Post, Body, Req, Query, Put, UseGuards } from '@nestjs/common';
import { EmotionsService } from './emotions.service';
import { CreateEmotionDto } from './dto/create-emotion.dto';
import {
  ApiBearerAuth,
  ApiExtraModels,
  ApiOkResponse,
  ApiOperation,
} from '@nestjs/swagger';
import { PaginatedQueryDto } from 'src/common/dto';
import { HttpRequest } from 'src/common/interfaces';
import { EmotionDto } from './dto/emotion.dto';
import { EmotionFindAllDto } from './dto/find-all-emotions.dto';
import { ActiveSubscriptionGuard } from '../subscribers/guards/active-subscription.guard';

@ApiBearerAuth()
@UseGuards(ActiveSubscriptionGuard)
@Controller('emotions')
export class EmotionsController {
  constructor(private readonly emotionsService: EmotionsService) {}

  @ApiExtraModels(PaginatedQueryDto)
  @ApiOperation({ operationId: 'createEmotions' })
  @ApiOkResponse({ type: [EmotionDto] })
  @Post()
  create(
    @Req() { user, timezone }: HttpRequest,
    @Body() { emotions, createdAt }: CreateEmotionDto,
  ) {
    return this.emotionsService.createMany({
      userId: user.id,
      timezone,
      emotions,
      createdAt,
    });
  }

  @ApiOperation({ operationId: 'updateEmotions' })
  @ApiOkResponse({ type: [EmotionDto] })
  @Put()
  updateAll(
    @Req() { user, timezone }: HttpRequest,
    @Body() { emotions, createdAt }: CreateEmotionDto,
  ) {
    return this.emotionsService.updateMany({
      userId: user.id,
      timezone,
      emotions,
      createdAt,
    });
  }

  @ApiExtraModels(PaginatedQueryDto)
  @ApiOperation({ operationId: 'getAllEmotions' })
  @ApiOkResponse({ type: EmotionFindAllDto })
  @Get()
  findAll(@Req() { user }: HttpRequest, @Query() query: PaginatedQueryDto) {
    return this.emotionsService.findAllUserEmotions({
      userId: user.id,
      ...query,
    });
  }
}
