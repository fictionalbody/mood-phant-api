import { ApiProperty } from '@nestjs/swagger';
import { IsPassword } from 'src/common/validators';

export class UpdatePasswordDto {
  @IsPassword()
  @ApiProperty()
  currentPassword: string;

  @IsPassword()
  @ApiProperty()
  newPassword: string;
}
