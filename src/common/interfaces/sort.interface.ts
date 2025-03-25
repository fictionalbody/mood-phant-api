export interface Sorting {
  sortBy: string;
  sortOrder: SortingOrder;
}

export const SORTING_ORDER_VALUES = ['ASC', 'DESC'] as const;
export type SortingOrder = (typeof SORTING_ORDER_VALUES)[number];
