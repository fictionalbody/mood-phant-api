import { ApiProperty } from '@nestjs/swagger';

export class SubscriberDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  paddleSubscriptionId!: string;

  @ApiProperty()
  status!: string;

  @ApiProperty()
  createdAt!: Date;
}

export class ManageSubscriptionResponseDto {
  @ApiProperty()
  url!: string;
}
