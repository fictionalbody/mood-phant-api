import { ApiProperty } from '@nestjs/swagger';
import { ROLES, TRoles } from '../../../configs/roles.config';

export class CreateUserDto {
  @ApiProperty()
  firstName: string;
  @ApiProperty()
  lastName: string;
  @ApiProperty()
  password: string;
  @ApiProperty()
  email: string;
  @ApiProperty({ enum: ROLES })
  role: TRoles;
}
