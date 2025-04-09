import * as dayjs from 'dayjs';

export type DateLike = Date | string | number | dayjs.Dayjs;

type DateRangeValidationParams = {
  date: DateLike;
  minDate?: DateLike;
  maxDate?: DateLike;
};

export class DateHelper {
  static getZoneDate = (date: DateLike, timezone: string) =>
    dayjs(date).tz(timezone);

  static getZoneStartAndEndOfDay(date: DateLike, timezone: string) {
    const zoned = dayjs(date).tz(timezone);
    return {
      dayStart: zoned.startOf('day').toDate(),
      dayEnd: zoned.endOf('day').toDate(),
    };
  }

  static getStartAndEndOfDay = (date: Date) => ({
    dayStart: dayjs(date).startOf('day').toDate(),
    dayEnd: dayjs(date).endOf('day').toDate(),
  });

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

  static dayjs = (date?: DateLike) => dayjs(date);
}
