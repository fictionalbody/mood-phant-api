import { IsEmail, IsNotEmpty, IsNumberString, Length } from 'class-validator';

import { ApiProperty } from '@nestjs/swagger';
import { IsPassword } from 'src/common/validators';

export class VerifyOtpDto {
  @IsNotEmpty()
  @IsEmail()
  @ApiProperty()
  email: string;

  @ApiProperty()
  @IsNotEmpty()
  @Length(6, 6)
  @IsNumberString()
  code: string;

  @ApiProperty()
  @IsPassword()
  newPassword: string;
}
