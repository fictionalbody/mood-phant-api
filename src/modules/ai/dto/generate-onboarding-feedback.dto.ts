import { ApiProperty } from '@nestjs/swagger';
import {
  registerDecorator,
  ValidationOptions,
  ValidationArguments,
  IsObject,
} from 'class-validator';

const MAX_KEYS = 20;
const MAX_STRING_LENGTH = 200;

function IsValidAnswersMap(validationOptions?: ValidationOptions) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      name: 'isValidAnswersMap',
      target: object.constructor,
      propertyName,
      options: validationOptions,
      validator: {
        validate(value: unknown, _args: ValidationArguments): boolean {
          if (
            typeof value !== 'object' ||
            value === null ||
            Array.isArray(value)
          ) {
            return false;
          }
          const entries = Object.entries(value as Record<string, unknown>);
          if (entries.length > MAX_KEYS) {
            return false;
          }
          for (const [, val] of entries) {
            if (Array.isArray(val)) {
              if (
                !val.every(
                  (v) => typeof v === 'string' && v.length <= MAX_STRING_LENGTH,
                )
              ) {
                return false;
              }
            } else {
              if (typeof val !== 'string' || val.length > MAX_STRING_LENGTH) {
                return false;
              }
            }
          }
          return true;
        },
        defaultMessage(_args: ValidationArguments): string {
          return (
            `answers must be an object with at most ${MAX_KEYS} keys; ` +
            `each value must be a string or string[] with each item at most ${MAX_STRING_LENGTH} characters`
          );
        },
      },
    });
  };
}

export class GenerateOnboardingFeedbackDto {
  @ApiProperty({
    description: 'User onboarding answers — stepId to selected value(s)',
    example: { goal: 'reduce_stress', tiredness: ['strongly_agree', 'agree'] },
  })
  @IsObject()
  @IsValidAnswersMap()
  answers: Record<string, string | string[]>;
}
