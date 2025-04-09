import { ApiProperty } from '@nestjs/swagger';
import { DictionaryDto } from 'src/modules/dictionaries/dto';
import { IsUUID } from 'class-validator';
import { Type } from 'class-transformer';

export class EmotionDto {
  @ApiProperty()
  @IsUUID()
  id: string;

  @ApiProperty()
  @IsUUID()
  userId: string;

  @ApiProperty()
  @IsUUID()
  emotionId: string;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;

  @ApiProperty({ type: () => DictionaryDto })
  @Type(() => DictionaryDto)
  emotion_dict: DictionaryDto;
}
