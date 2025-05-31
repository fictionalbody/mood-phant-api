import { IsOptional, Max, Min } from 'class-validator';

import { ApiPropertyOptional } from '@nestjs/swagger';
import { DateRangeQueryDto } from 'src/common/dto';
import { Transform } from 'class-transformer';

export class FrequentEmotionsQueryDto extends DateRangeQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @Transform(({ value }) => Number(value))
  @Min(1)
  @Max(5)
  limit?: number = 3;

  override get maxDays(): number {
    return 62;
  }
}
