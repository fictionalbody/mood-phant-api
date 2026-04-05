import { ApiProperty } from '@nestjs/swagger';

export class AiResponseDto {
  @ApiProperty({ description: 'Short personalized title (4-8 words)' })
  title: string;

  @ApiProperty({ description: 'Personalized insight (2-3 sentences)' })
  description: string;
}
