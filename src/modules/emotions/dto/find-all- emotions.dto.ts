import { ApiProperty } from '@nestjs/swagger';
import { EmotionDto } from './emotion.dto';

export class EmotionFindAllDto {
  @ApiProperty({ type: [EmotionDto] })
  emotions: EmotionDto[];

  @ApiProperty()
  total: number;
}
