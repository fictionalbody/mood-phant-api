import {
  IsDate,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';
import { SORTING_ORDER_VALUES, SortingOrder } from '../interfaces';

import { ApiPropertyOptional } from '@nestjs/swagger';
import { DateRangeQueryDto } from './date-range-query.dto';
import { Type } from 'class-transformer';

const DEFAULT_PAGE = 1;
const DEFAULT_PAGE_SIZE = 10;
const MAX_PAGE_SIZE = 100;
const DEFAULT_SORT_BY = 'createdAt';
const DEFAULT_SORT_ORDER = 'DESC';

export class PaginatedQueryDto extends DateRangeQueryDto {
  @ApiPropertyOptional({
    description: 'Page number to retrieve (starts from 1)',
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  page?: number = DEFAULT_PAGE;

  @ApiPropertyOptional({
    maximum: MAX_PAGE_SIZE,
    description: `Number of records per page (max ${MAX_PAGE_SIZE})`,
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Max(MAX_PAGE_SIZE)
  pageSize?: number = DEFAULT_PAGE_SIZE;

  @ApiPropertyOptional({
    description: 'Field name to sort by (e.g. "createdAt")',
  })
  @IsOptional()
  @IsString()
  sortBy?: string = DEFAULT_SORT_BY;

  @ApiPropertyOptional({
    enum: SORTING_ORDER_VALUES,
    description: 'Sorting direction: ASC (ascending) or DESC (descending)',
  })
  @IsOptional()
  @IsIn(SORTING_ORDER_VALUES)
  sortOrder?: SortingOrder = DEFAULT_SORT_ORDER;
}
