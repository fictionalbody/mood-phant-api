import { AtLeastOneField, IsValidDateRange } from '../validators';
import { IsDate, IsOptional, Validate } from 'class-validator';

import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class DateRangeQueryDto {
  @ApiPropertyOptional({
    type: String,
    description: 'Start date in ISO format (e.g. 2025-03-22T00:00:00.000Z)',
  })
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  from?: Date;

  @ApiPropertyOptional({
    type: String,
    description: 'End date in ISO format (e.g. 2025-03-22T00:00:00.000Z)',
  })
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  to?: Date;

  @AtLeastOneField(['from', 'to'], {
    message: 'At least one of "from" or "to" must be provided.',
  })
  private readonly _atLeastOneField?: unknown;

  get maxDays(): number {
    return 31;
  }

  @IsValidDateRange()
  private readonly _checkDateRange?: unknown;
}
