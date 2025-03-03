import { Sorting } from '../interfaces/sort.interface';
import { Order } from 'sequelize';

export class QueryHelper {
  static getPagination(page: number, pageSize: number) {
    return {
      limit: pageSize,
      offset: (page - 1) * pageSize,
    };
  }

  static getSorting({ sortBy, sortOrder }: Sorting): Order {
    return [[sortBy, sortOrder]];
  }
}
