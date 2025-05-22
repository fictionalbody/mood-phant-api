import { ApiProperty, OmitType } from '@nestjs/swagger';

import { EmotionDto } from 'src/modules/emotions/dto';
import { FeelingDto } from 'src/modules/feelings/dto';
import { MoodDto } from 'src/modules/moods/dto/mood.dto';
import { UserDto } from './user.dto';

export class UserEmotionDto extends OmitType(EmotionDto, [
  'emotion_dict',
] as const) {}
export class UserFeelingDto extends OmitType(FeelingDto, [
  'feeling_dict',
] as const) {}

export class ResponseUserEntriesDto extends UserDto {
  @ApiProperty({ type: [MoodDto] })
  moods: MoodDto[];
  @ApiProperty({ type: [UserEmotionDto] })
  emotions: EmotionDto[];
  @ApiProperty({ type: [UserFeelingDto] })
  feelings: Omit<FeelingDto, 'feeling_dict'>[];
}
