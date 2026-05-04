import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Req,
  Query,
  UseGuards,
} from '@nestjs/common';
import { MoodsService } from './moods.service';
import { CreateMoodDto } from './dto/create-mood.dto';
import {
  ApiBearerAuth,
  ApiExtraModels,
  ApiOkResponse,
  ApiOperation,
} from '@nestjs/swagger';
import { MoodDto } from './dto/mood.dto';
import { HttpRequest } from 'src/common/interfaces';
import { PaginatedQueryDto } from 'src/common/dto';
import { MoodFindAllDto } from './dto/find-all-mood.dto';
import { ApiTimezoneHeader } from 'src/common/decorators';
import { UpdateMoodDto } from './dto/update-mood.dto';
import { FindAllMoodQuery } from './dto/find-all-mood-query.dto';
import { ActiveSubscriptionGuard } from '../subscribers/guards/active-subscription.guard';

@ApiTimezoneHeader()
@ApiBearerAuth()
@UseGuards(ActiveSubscriptionGuard)
@Controller('moods')
export class MoodsController {
  constructor(private readonly moodsService: MoodsService) {}

  @ApiOperation({ operationId: 'createMood' })
  @ApiOkResponse({ type: MoodDto })
  @Post()
  create(
    @Req() { user, timezone }: HttpRequest,
    @Body() createMoodDto: CreateMoodDto,
  ) {
    return this.moodsService.create({
      rating: createMoodDto.rating,
      userId: user.id,
      createdAt: createMoodDto.createdAt,
      timezone,
    });
  }

  @ApiExtraModels(FindAllMoodQuery)
  @ApiOperation({ operationId: 'getAllMoods' })
  @ApiOkResponse({ type: MoodFindAllDto })
  @Get()
  findAll(@Req() { user }: HttpRequest, @Query() query: FindAllMoodQuery) {
    return this.moodsService.findAllUserMoods({
      userId: user.id,
      ...query,
    });
  }

  @ApiOperation({ operationId: 'getMoodById' })
  @ApiOkResponse({ type: MoodDto })
  @Get(':id')
  findUserMoodById(@Req() { user }: HttpRequest, @Param('id') id: string) {
    return this.moodsService.findUserMoodById(user.id, id);
  }

  @ApiOperation({ operationId: 'updMoodById' })
  @Patch(':id')
  update(
    @Req() { user: { id: userId } }: HttpRequest,
    @Param('id') id: string,
    @Body() { rating }: UpdateMoodDto,
  ) {
    return this.moodsService.updateById({
      id,
      userId,
      rating,
    });
  }

  // @ResourceOwner()
  // @Delete(':id')
  // remove(@Param('id') id: string) {
  //   return this.moodsService.remove(+id);
  // }
}
