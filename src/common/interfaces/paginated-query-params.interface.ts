import { SortingOrder } from './sort.interface';

export interface PaginatedQueryParams {
  page?: number;
  pageSize?: number;
  sortBy?: string;
  sortOrder?: SortingOrder;
  from?: Date | undefined;
  to?: Date | undefined;
}
