import { IsDate, MaxLength, MinLength } from 'class-validator';

import { ApiProperty } from '@nestjs/swagger';
import { IsNotOlderThanDays } from 'src/common/validators';
import { Type } from 'class-transformer';

export class CreateThoughtDto {
  @ApiProperty()
  @MaxLength(120)
  content: string;

  @IsDate()
  @Type(() => Date)
  @IsNotOlderThanDays(31)
  @ApiProperty({
    description:
      'date in ISO format (e.g. 2025-03-22T00:00:00.000Z) and short (e.g. 2025-03-22) formats.',
  })
  createdAt: Date;
}
