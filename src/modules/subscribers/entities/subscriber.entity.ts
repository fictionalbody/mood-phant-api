import { Entity, ManyToOne, Property } from '@mikro-orm/core';

import { BaseEntity } from 'src/common/entities';
import { User } from 'src/modules/users/entities/user.entity';

@Entity({ tableName: 'subscribers' })
export class Subscriber extends BaseEntity {
  @ManyToOne(() => User)
  user!: User;

  @Property({ unique: true })
  paddleSubscriptionId!: string;

  @Property()
  paddleCustomerId!: string;

  /** Paddle Billing `subscription.status`; kept in sync by webhooks. */
  @Property()
  status!: string;
}
