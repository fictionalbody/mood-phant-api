import { IsDate, Max, Min } from 'class-validator';

import { ApiProperty } from '@nestjs/swagger';
import { IsNotOlderThanDays } from 'src/common/validators';
import { Type } from 'class-transformer';

export class CreateMoodDto {
  @Min(1)
  @Max(5)
  @ApiProperty()
  rating: number;

  @IsDate()
  @Type(() => Date)
  @IsNotOlderThanDays(62)
  @ApiProperty()
  createdAt: Date;
}
