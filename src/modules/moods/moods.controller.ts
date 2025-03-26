import { Controller, Get, Post, Body, Param, Req, Query } from '@nestjs/common';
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

@ApiTimezoneHeader()
@ApiBearerAuth()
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
      timezone,
    });
  }

  @ApiExtraModels(PaginatedQueryDto)
  @ApiOperation({ operationId: 'getAllMoods' })
  @ApiOkResponse({ type: MoodFindAllDto })
  @Get()
  findAll(
    @Req() { user, timezone }: HttpRequest,
    @Query() query: PaginatedQueryDto,
  ) {
    return this.moodsService.findAllUserMoods({
      userId: user.id,
      timezone: timezone,
      ...query,
    });
  }

  @ApiOperation({ operationId: 'getMoodById' })
  @ApiOkResponse({ type: MoodDto })
  @Get(':id')
  findUserMoodById(@Req() { user }: HttpRequest, @Param('id') id: string) {
    return this.moodsService.findUserMoodById(user.id, id);
  }

  // @ResourceOwner()
  // @Patch(':id')
  // update(@Param('id') id: string, @Body() updateMoodDto: UpdateMoodDto) {
  //   return this.moodsService.update(+id, updateMoodDto);
  // }

  // @ResourceOwner()
  // @Delete(':id')
  // remove(@Param('id') id: string) {
  //   return this.moodsService.remove(+id);
  // }
}
