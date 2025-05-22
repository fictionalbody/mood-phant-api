import { IsDate, MaxLength, MinLength } from 'class-validator';

import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class CreateThoughtDto {
  @ApiProperty()
  @MinLength(1)
  @MaxLength(60)
  title: string;

  @ApiProperty()
  @MaxLength(3000)
  content: string;

  // @ApiProperty({
  //   description:
  //     'date in ISO format (e.g. 2025-03-22T00:00:00.000Z) and short (e.g. 2025-03-22) formats.',
  // })
  // @Type(() => Date)
  // @IsDate()
  // appearedAt: Date;
}
