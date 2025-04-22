// push-subscription.dto.ts

import { IsObject, IsOptional, IsString } from 'class-validator';

import { ApiProperty } from '@nestjs/swagger';

export class PushSubscriptionDto {
  @ApiProperty()
  @IsString()
  endpoint: string;

  @ApiProperty({ required: false })
  @IsOptional()
  expirationTime?: number;

  @ApiProperty({
    type: 'object',
    example: {
      p256dh: 'string',
      auth: 'string',
    },
    additionalProperties: false,
  })
  @IsObject()
  keys: {
    p256dh: string;
    auth: string;
  };
}
