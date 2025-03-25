import { ApiProperty } from '@nestjs/swagger';
import { ThoughtDto } from './thought.dto';

export class ThoughtListDto {
  @ApiProperty({ type: [ThoughtDto] })
  thoughts: ThoughtDto[];

  @ApiProperty()
  total: number;
}
