import { ApiProperty } from '@nestjs/swagger';
import { FeelingDto } from './feeling.dto';

export class FeelingFindAllDto {
  @ApiProperty({ type: [FeelingDto] })
  feelings: FeelingDto[];

  @ApiProperty()
  total: number;
}
