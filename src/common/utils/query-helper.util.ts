import * as dayjs from 'dayjs';

import { QueryOrder } from '@mikro-orm/core';
import { Sorting } from '../interfaces/sort.interface';

export type CreatedAtRange =
  | { $gte: Date; $lte: Date }
  | { $gte: Date }
  | { $lte: Date };

const MAX_DATE_RANGE_DAYS = 30;

export class QueryHelper {
  static getPagination(page: number, pageSize: number) {
    return {
      limit: pageSize,
      offset: (page - 1) * pageSize,
    };
  }

  static getSorting({
    sortBy,
    sortOrder,
  }: Sorting): Record<string, QueryOrder> {
    return {
      [sortBy]: sortOrder === 'DESC' ? QueryOrder.DESC : QueryOrder.ASC,
    };
  }

  static getDateRange(from?: Date, to?: Date): CreatedAtRange | undefined {
    if (from && to) {
      return { $gte: from, $lte: to };
    } else if (from) {
      return { $gte: from };
    } else if (to) {
      return { $lte: to };
    }
    return undefined;
  }

  static getDateRangeViolationReason(
    from?: Date,
    to?: Date,
    maxDays = MAX_DATE_RANGE_DAYS,
  ): string | null {
    const now = dayjs();

    if (from && to) {
      const diffDays = dayjs(to).diff(dayjs(from), 'day');
      if (diffDays < 0 || diffDays > maxDays) {
        return `The range between "from" and "to" cannot exceed ${maxDays} days`;
      }
    } else if (from) {
      const diffDays = now.diff(dayjs(from), 'day');
      if (diffDays > maxDays) {
        return `The "from" date cannot be more than ${maxDays} days in the past`;
      }
    } else if (to) {
      const diffDays = dayjs(to).diff(now, 'day');
      if (diffDays < -maxDays) {
        return `The "to" date cannot be more than ${maxDays} days in the future`;
      }
    }

    return null;
  }
}
