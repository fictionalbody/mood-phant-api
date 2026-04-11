import {
  ValidationArguments,
  ValidationOptions,
  registerDecorator,
} from 'class-validator';

import { DateHelper } from '../utils';

export function IsValidDateRange(validationOptions?: ValidationOptions) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      name: 'isValidDateRange',
      target: object.constructor,
      propertyName: propertyName,
      options: validationOptions,
      validator: {
        validate(_: any, args: ValidationArguments) {
          const { from, to, maxDays } = args.object as any;
          const effectiveMaxDays =
            typeof maxDays === 'function'
              ? maxDays.call(args.object)
              : typeof maxDays === 'number'
                ? maxDays
                : 31;

          if (from && to) {
            const diffDays = DateHelper.dayjs(to).diff(
              DateHelper.dayjs(from),
              'day',
            );
            return diffDays >= 0 && diffDays <= effectiveMaxDays;
          } else if (from) {
            const now = DateHelper.dayjs();
            const diffDays = now.diff(DateHelper.dayjs(from), 'day');
            return diffDays <= effectiveMaxDays;
          } else if (to) {
            const now = DateHelper.dayjs();
            const diffDays = DateHelper.dayjs(to).diff(now, 'day');
            return diffDays >= -effectiveMaxDays;
          }
          return true;
        },
        defaultMessage(args: ValidationArguments) {
          const { maxDays } = args.object as any;
          const effectiveMaxDays =
            typeof maxDays === 'function'
              ? maxDays.call(args.object)
              : typeof maxDays === 'number'
                ? maxDays
                : 31;
          return `Date range cannot exceed ${effectiveMaxDays} days.`;
        },
      },
    });
  };
}
