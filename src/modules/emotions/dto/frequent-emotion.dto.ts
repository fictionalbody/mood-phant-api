import { ApiProperty } from '@nestjs/swagger';

export class FrequentEmotionDto {
  @ApiProperty()
  emotionId: string;

  @ApiProperty()
  name: string;

  @ApiProperty()
  count: number;
}
