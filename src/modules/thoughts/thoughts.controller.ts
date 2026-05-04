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
import { ThoughtsService } from './thoughts.service';
import { CreateThoughtDto } from './dto/create-thought.dto';
import {
  ApiBearerAuth,
  ApiExtraModels,
  ApiOkResponse,
  ApiOperation,
} from '@nestjs/swagger';
import { ThoughtDto, ThoughtListDto, UpdateThoughtDto } from './dto';
import { HttpRequest } from 'src/common/interfaces';
import { PaginatedQueryDto } from 'src/common/dto';
import { ApiTimezoneHeader } from 'src/common/decorators';
import { ActiveSubscriptionGuard } from '../subscribers/guards/active-subscription.guard';

@ApiTimezoneHeader()
@ApiBearerAuth()
@UseGuards(ActiveSubscriptionGuard)
@Controller('thoughts')
export class ThoughtsController {
  constructor(private readonly thoughtsService: ThoughtsService) {}

  @ApiOperation({ operationId: 'createThought' })
  @ApiOkResponse({ type: ThoughtDto })
  @Post()
  create(
    @Req() { user, timezone }: HttpRequest,
    @Body() createThoughtDto: CreateThoughtDto,
  ) {
    return this.thoughtsService.create({
      ...createThoughtDto,
      userId: user.id,
      timezone,
    });
  }

  @ApiExtraModels(PaginatedQueryDto)
  @ApiOperation({ operationId: 'getAllThoughts' })
  @ApiOkResponse({ type: ThoughtListDto })
  @Get()
  findAll(@Req() { user }: HttpRequest, @Query() query: PaginatedQueryDto) {
    return this.thoughtsService.findAllUserThoughts({
      userId: user.id,
      ...query,
    });
  }

  @ApiOperation({ operationId: 'updThought' })
  @ApiOkResponse({ type: ThoughtDto })
  @Patch(':id')
  update(
    @Req() { user, timezone }: HttpRequest,
    @Param('id') id: string,
    @Body() updateThoughtDto: UpdateThoughtDto,
  ) {
    return this.thoughtsService.update({
      userId: user.id,
      id,
      timezone,
      ...updateThoughtDto,
    });
  }

  @ApiOperation({ operationId: 'getThoughtById' })
  @ApiOkResponse({ type: ThoughtDto })
  @Get(':id')
  findOne(@Req() { user }: HttpRequest, @Param('id') id: string) {
    return this.thoughtsService.findById({
      id,
      userId: user.id,
    });
  }

  // @Delete(':id')
  // remove(@Param('id') id: string) {
  //   return this.thoughtsService.remove(+id);
  // }
}
