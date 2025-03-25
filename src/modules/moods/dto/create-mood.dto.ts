import { ApiProperty } from '@nestjs/swagger';
import { IsUUID, Max, Min } from 'class-validator';

export class CreateMoodDto {
  @Min(1)
  @Max(10)
  @ApiProperty()
  rating: number;
}
