import { PaginatedQueryDto } from 'src/common/dto';

export class FindAllMoodQuery extends PaginatedQueryDto {
  override get maxDays(): number {
    return 62;
  }
}
