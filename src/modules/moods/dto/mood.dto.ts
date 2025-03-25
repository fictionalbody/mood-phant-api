import { ApiProperty } from '@nestjs/swagger';
import { IsUUID, Max, Min } from 'class-validator';

export class MoodDto {
  @ApiProperty()
  @IsUUID()
  id: string;

  @Min(1)
  @Max(10)
  @ApiProperty()
  rating: number;

  @ApiProperty()
  createdAt: string;

  @ApiProperty()
  updatedAt: string;

  @ApiProperty()
  userId: string;
}
