import { ApiProperty } from '@nestjs/swagger';
import { CreateThoughtDto } from './create-thought.dto';
import { IsUUID } from 'class-validator';

export class ThoughtDto extends CreateThoughtDto {
  @ApiProperty()
  @IsUUID()
  id: string;

  @ApiProperty()
  @IsUUID()
  userId: string;

  @ApiProperty()
  createdAt: Date;
}
