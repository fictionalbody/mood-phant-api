import { IsNotEmpty, IsString, Matches, MinLength } from 'class-validator';

import { applyDecorators } from '@nestjs/common';

export function IsPassword() {
  return applyDecorators(
    IsNotEmpty(),
    IsString(),
    MinLength(8, { message: 'Password must be at least 8 characters long' }),
    Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[\W_]).+$/, {
      message:
        'Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character',
    }),
  );
}
