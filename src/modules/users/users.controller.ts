import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
} from '@nestjs/common';
import { UsersService } from './users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ResourceOwner, Roles } from 'src/common/decorators';
import { ROLES } from 'src/configs/roles.config';

@ApiBearerAuth()
@ApiTags('Users')
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @ApiOperation({ operationId: 'createUser' })
  @Roles(ROLES.ADMIN)
  @Post()
  create(@Body() createUserDto: CreateUserDto) {
    return this.usersService.create(createUserDto);
  }

  // @ApiOperation({ operationId: 'getUsers' })
  // @Roles(ROLES.ADMIN)
  // @Get()
  // //TODO: ADD types for pagination
  // findAll() {
  //   return this.usersService.findAll();
  // }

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
