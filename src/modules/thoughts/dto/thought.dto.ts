import { ApiProperty } from '@nestjs/swagger';
import { CreateThoughtDto } from './create-thought.dto';
import { IsDate, IsUUID, MaxLength, MinLength } from 'class-validator';
import { Type } from 'class-transformer';

export class ThoughtDto extends CreateThoughtDto {
  @ApiProperty()
  @IsUUID()
  id: string;

  @ApiProperty()
  @IsUUID()
  userId: string;
}
