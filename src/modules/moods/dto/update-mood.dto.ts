import { CreateMoodDto } from './create-mood.dto';
import { PickType } from '@nestjs/swagger';

export class UpdateMoodDto extends PickType(CreateMoodDto, [
  'rating',
] as const) {}
