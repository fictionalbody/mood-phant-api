import {
  ValidationArguments,
  ValidationOptions,
  registerDecorator,
} from 'class-validator';

import { DateHelper } from '../utils';
import dayjs from 'dayjs';

export function IsNotOlderThanDays(
  days: number,
  validationOptions?: ValidationOptions,
) {
  return function (object: Object, propertyName: string) {
    registerDecorator({
      name: 'isNotOlderThanDays',
      target: object.constructor,
      propertyName,
      constraints: [days],
      options: validationOptions,
      validator: {
        validate(value: any, args: ValidationArguments) {
          if (!value) return false;
          const date = DateHelper.dayjs(value);
          if (!date.isValid()) return false;

          const maxAge = DateHelper.dayjs().subtract(
            args.constraints[0],
            'day',
          );
          const now = DateHelper.dayjs();

          return date.isAfter(maxAge) && date.isBefore(now.add(1, 'second'));
        },
        defaultMessage(args: ValidationArguments) {
          return `${args.property} must be within the last ${args.constraints[0]} day(s) and not in the future`;
        },
      },
    });
  };
}
