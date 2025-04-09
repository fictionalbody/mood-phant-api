import { ArrayMaxSize, IsArray, IsUUID } from 'class-validator';

import { ApiProperty } from '@nestjs/swagger';

export class CreateFeelingsDto {
  @IsArray()
  @ArrayMaxSize(3)
  @IsUUID('all', { each: true })
  @ApiProperty({ type: [String] })
  feelings: string[];
}
