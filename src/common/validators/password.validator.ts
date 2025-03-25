import { applyDecorators } from '@nestjs/common';
import { IsString, MinLength, IsNotEmpty, Matches } from 'class-validator';

export function IsPassword() {
  return applyDecorators(
    IsNotEmpty(),
    IsString(),
    MinLength(8, { message: 'Password must be at least 8 characters long' }),
    Matches(/(?=.*\d)(?=.*[a-z])(?=.*[A-Z])(?=.*\W)/, {
      message:
        'Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character',
    }),
  );
}
