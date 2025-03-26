import { PaginatedQueryParams } from 'src/common/interfaces/paginated-query-params.interface';

export interface MoodFindAllParams extends PaginatedQueryParams {
  userId: string;
  timezone: string;
}
