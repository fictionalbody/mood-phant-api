import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { UsersService } from './users.service';
import { UpdateUserDto } from './dto/update-user.dto';
import {
  ApiBearerAuth,
  ApiExtraModels,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { ResourceOwner } from 'src/common/decorators';
import { DateRangeQueryDto } from 'src/common/dto';
import { ResponseUserEntriesDto } from './dto';

import { ActiveSubscriptionGuard } from '../subscribers/guards/active-subscription.guard';

@ApiBearerAuth()
@ApiTags('Users')
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  // @ApiOperation({ operationId: 'createUser' })
  // @Roles(ROLES.ADMIN)
  // @Post()
  // create(@Body() createUserDto: CreateUserDto) {
  //   return this.usersService.createUser(createUserDto);
  // }

  // @ApiOperation({ operationId: 'getUsers' })
  // @Roles(ROLES.ADMIN)
  // @Get()
  // //TODO: ADD types for pagination
  // findAll() {
  //   return this.usersService.findAll();
  // }

  @ApiOperation({ operationId: 'getUserWithEntitiesByPeriod' })
  @ApiOkResponse({
    type: ResponseUserEntriesDto,
  })
  @ApiExtraModels(DateRangeQueryDto)
  @ResourceOwner()
  @UseGuards(ActiveSubscriptionGuard)
  @Get(':id/entries')
  async getUserWithEntitiesByPeriod(
    @Param('id') id: string,
    @Query() { from, to }: DateRangeQueryDto,
  ) {
    return this.usersService.getUserWithEntitiesByPeriod(id, from, to);
  }

  @ApiOperation({ operationId: 'getUserById' })
  @ResourceOwner()
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.usersService.findOne(id);
  }

  @ApiOperation({ operationId: 'updUserById' })
  @ResourceOwner()
  @Patch(':id')
  update(@Param('id') id: string, @Body() updateUserDto: UpdateUserDto) {
    return this.usersService.update(id, updateUserDto);
  }

  // @ApiOperation({ operationId: 'deleteUserById' })
  // @ResourceOwner()
  // @Delete(':id')
  // remove(@Param('id') id: string) {
  //   return this.usersService.remove(id);
  // }
}
