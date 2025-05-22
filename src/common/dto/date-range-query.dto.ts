import {
  IsDate,
  IsOptional,
  Validate,
  ValidationArguments,
  ValidatorConstraint,
  ValidatorConstraintInterface,
} from 'class-validator';

import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

@ValidatorConstraint({ name: 'AtLeastOneField', async: false })
class AtLeastOneFieldConstraint implements ValidatorConstraintInterface {
  validate(_: any, args: ValidationArguments) {
    const obj = args.object as any;
    return obj.from != null || obj.to != null;
  }

  defaultMessage(args: ValidationArguments) {
    return 'At least one of "from" or "to" must be provided.';
  }
}

export class DateRangeQueryDto {
  @ApiPropertyOptional({
    type: String,
    description: 'Start date in ISO format (e.g. 2025-03-22T00:00:00.000Z)',
  })
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  from?: Date;

  @ApiPropertyOptional({
    type: String,
    description: 'End date in ISO format (e.g. 2025-03-22T00:00:00.000Z)',
  })
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  to?: Date;

  @Validate(AtLeastOneFieldConstraint)
  private readonly _checkAtLeastOne?: unknown;
}
