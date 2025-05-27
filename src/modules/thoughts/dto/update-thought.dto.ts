import { CreateThoughtDto } from './create-thought.dto';
import { PickType } from '@nestjs/swagger';

export class UpdateThoughtDto extends PickType(CreateThoughtDto, [
  'content',
] as const) {}
