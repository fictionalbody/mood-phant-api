import { ArrayMaxSize, IsArray, IsDate, IsUUID } from 'class-validator';

import { ApiProperty } from '@nestjs/swagger';
import { IsNotOlderThanDays } from 'src/common/validators';
import { Type } from 'class-transformer';

export class CreateEmotionDto {
  @IsArray()
  @IsUUID('all', { each: true })
  @ApiProperty({ type: [String] })
  emotions: string[];

  @IsDate()
  @Type(() => Date)
  @IsNotOlderThanDays(62)
  @ApiProperty()
  createdAt: Date;
}
