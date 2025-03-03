export interface Sorting {
  sortBy: string;
  sortOrder: SortingOrder;
}

export type SortingOrder = 'ASC' | 'DESC';
