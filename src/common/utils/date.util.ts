import * as dayjs from 'dayjs';

import { toZonedTime } from 'date-fns-tz';

type DateRangeValidationParams = {
  date: Date;
  minDate?: Date;
  maxDate?: Date;
};

export class DateHelper {
  static getStartAndEndOfDay = (date: Date) => ({
    dayStart: dayjs(date).startOf('day').toDate(),
    dayEnd: dayjs(date).endOf('day').toDate(),
  });
  static getZoneStartAndEndOfDay = (date: Date, timezone: string) => {
    return this.getStartAndEndOfDay(this.getZoneDate(date, timezone));
  };
  static getZoneDate = (date: Date, timezone: string) => {
    return toZonedTime(date, timezone);
  };

  static getDateRangeViolationReason = ({
    date,
    minDate,
    maxDate,
  }: DateRangeValidationParams): string | null => {
    const target = dayjs(date).startOf('day');

    if (maxDate && target.isAfter(dayjs(maxDate).startOf('day'))) {
      return `Date must not be after ${dayjs(maxDate).format('YYYY-MM-DD')}`;
    }

    if (minDate && target.isBefore(dayjs(minDate).startOf('day'))) {
      return `Date must not be before ${dayjs(minDate).format('YYYY-MM-DD')}`;
    }

    return null;
  };

  static dayjs = (date?: Date) => dayjs(date);
}
