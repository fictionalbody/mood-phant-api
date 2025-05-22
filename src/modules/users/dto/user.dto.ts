import { ROLES, TRoles } from '../../../configs/roles.config';

import { ApiProperty } from '@nestjs/swagger';

export class UserDto {
  @ApiProperty()
  id: string;
  @ApiProperty()
  firstName: string;
  @ApiProperty()
  lastName: string;
  @ApiProperty()
  email: string;
  @ApiProperty({ enum: ROLES })
  role: TRoles;
}
