import { Controller, Post, Body, Req, Get, Query, Put, UseGuards } from '@nestjs/common';
import { FeelingsService } from './feelings.service';
import {
  ApiBearerAuth,
  ApiExtraModels,
  ApiOkResponse,
  ApiOperation,
} from '@nestjs/swagger';
import { PaginatedQueryDto } from 'src/common/dto';
import { CreateFeelingsDto, FeelingDto } from './dto';
import { HttpRequest } from 'src/common/interfaces';
import { FeelingFindAllDto } from './dto/find-all-feelings.dto';
import { ActiveSubscriptionGuard } from '../subscribers/guards/active-subscription.guard';

@ApiBearerAuth()
@UseGuards(ActiveSubscriptionGuard)
@Controller('feelings')
export class FeelingsController {
  constructor(private readonly feelingsService: FeelingsService) {}

  @ApiExtraModels(PaginatedQueryDto)
  @ApiOperation({ operationId: 'createFeelings' })
  @ApiOkResponse({ type: [FeelingDto] })
  @Post()
  create(
    @Req() { user, timezone }: HttpRequest,
    @Body() { feelings, createdAt }: CreateFeelingsDto,
  ) {
    return this.feelingsService.createMany({
      userId: user.id,
      timezone,
      feelings,
      createdAt,
    });
  }

  @ApiOperation({ operationId: 'updateFeelings' })
  @ApiOkResponse({ type: [FeelingDto] })
  @Put()
  updateAll(
    @Req() { user, timezone }: HttpRequest,
    @Body() { feelings, createdAt }: CreateFeelingsDto,
  ) {
    return this.feelingsService.updateMany({
      userId: user.id,
      timezone,
      feelings,
      createdAt,
    });
  }
  @ApiExtraModels(PaginatedQueryDto)
  @ApiOperation({ operationId: 'getAllFeelings' })
  @ApiOkResponse({ type: FeelingFindAllDto })
  @Get()
  findAll(@Req() { user }: HttpRequest, @Query() query: PaginatedQueryDto) {
    return this.feelingsService.findAllUserFeelings({
      userId: user.id,
      ...query,
    });
  }
}
