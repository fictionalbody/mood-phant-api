import { ArrayMaxSize, IsArray, IsUUID } from 'class-validator';

import { ApiProperty } from '@nestjs/swagger';

export class CreateFeelingsDto {
  @IsArray()
  @IsUUID('all', { each: true })
  @ApiProperty({ type: [String] })
  feelings: string[];
}
