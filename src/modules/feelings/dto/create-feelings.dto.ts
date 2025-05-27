import { ArrayMaxSize, IsArray, IsDate, IsUUID } from 'class-validator';

import { ApiProperty } from '@nestjs/swagger';
import { IsNotOlderThanDays } from 'src/common/validators';
import { Type } from 'class-transformer';

export class CreateFeelingsDto {
  @IsArray()
  @IsUUID('all', { each: true })
  @ApiProperty({ type: [String] })
  feelings: string[];

  @IsDate()
  @Type(() => Date)
  @IsNotOlderThanDays(31)
  @ApiProperty()
  createdAt: Date;
}
