import { PaginatedQueryParams } from 'src/common/interfaces';

export interface FeelingFindAllParams extends PaginatedQueryParams {
  userId: string;
}
