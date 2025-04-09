import { PaginatedQueryParams } from 'src/common/interfaces';

export interface MoodFindAllParams extends PaginatedQueryParams {
  userId: string;
}
