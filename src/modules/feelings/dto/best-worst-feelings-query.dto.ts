import { DateRangeQueryDto } from 'src/common/dto';

export class BestWorstFeelingsQueryDto extends DateRangeQueryDto {
  override get maxDays(): number {
    return 62;
  }
}
