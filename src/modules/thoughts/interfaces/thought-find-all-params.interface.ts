import { PaginatedQueryParams } from 'src/common/interfaces/paginated-query-params.interface';

export interface ThoughtFindAllParams extends PaginatedQueryParams {
  userId: string;
}
