import { Max, Min } from 'class-validator';

import { ApiProperty } from '@nestjs/swagger';

export class CreateMoodDto {
  @Min(1)
  @Max(10)
  @ApiProperty()
  rating: number;
}
