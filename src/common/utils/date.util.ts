import * as dayjs from 'dayjs';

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
}
