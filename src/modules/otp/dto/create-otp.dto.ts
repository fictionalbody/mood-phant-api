import { IsEmail, IsNotEmpty } from 'class-validator';

import { ApiProperty } from '@nestjs/swagger';

export class CreateOtpDto {
  @IsNotEmpty()
  @IsEmail()
  @ApiProperty()
  email: string;
}
