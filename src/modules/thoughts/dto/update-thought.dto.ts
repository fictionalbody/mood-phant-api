import { PartialType } from '@nestjs/swagger';
import { CreateThoughtDto } from './create-thought.dto';

export class UpdateThoughtDto extends PartialType(CreateThoughtDto) {}
