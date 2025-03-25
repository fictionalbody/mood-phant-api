import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsOptional,
  IsNumber,
  IsString,
  IsIn,
  Max,
  Min,
  IsDate,
} from 'class-validator';
import { SORTING_ORDER_VALUES, SortingOrder } from '../interfaces';
import { Type } from 'class-transformer';

const DEFAULT_PAGE = 1;
const DEFAULT_PAGE_SIZE = 10;
const MAX_PAGE_SIZE = 50;
const DEFAULT_SORT_BY = 'createdAt';
const DEFAULT_SORT_ORDER = 'DESC';

export class PaginatedQueryDto {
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

  @ApiPropertyOptional({
    type: String,
    description:
      'Start date in ISO format (e.g. 2025-03-22T00:00:00.000Z) and short (e.g. 2025-03-22) formats.',
  })
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  from?: Date;

  @ApiPropertyOptional({
    type: String,
    description:
      'Start date in ISO format (e.g. 2025-03-22T00:00:00.000Z) and short (e.g. 2025-03-22) formats.',
  })
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  to?: Date;
}
