import { PaginatedQueryParams } from 'src/common/interfaces';

export interface EmotionFindAllParams extends PaginatedQueryParams {
  userId: string;
}
