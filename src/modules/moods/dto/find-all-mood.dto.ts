import { ApiProperty } from '@nestjs/swagger';
import { MoodDto } from './mood.dto';

export class MoodFindAllDto {
  @ApiProperty({ type: [MoodDto] })
  moods: MoodDto[];

  @ApiProperty()
  total: number;
}
