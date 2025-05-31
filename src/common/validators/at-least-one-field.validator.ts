import {
  ValidationArguments,
  ValidationOptions,
  registerDecorator,
} from 'class-validator';

export function AtLeastOneField(
  fields: string[] = [],
  validationOptions?: ValidationOptions,
) {
  return function (object: Object, propertyName: string) {
    registerDecorator({
      name: 'atLeastOneField',
      target: object.constructor,
      propertyName: propertyName,
      constraints: [fields],
      options: validationOptions,
      validator: {
        validate(_: any, args: ValidationArguments) {
          const obj = args.object as any;
          return fields.some(
            (field) => obj[field] != null && obj[field] !== '',
          );
        },
        defaultMessage(args: ValidationArguments) {
          return `At least one of the following fields must be provided: ${fields.join(', ')}`;
        },
      },
    });
  };
}
