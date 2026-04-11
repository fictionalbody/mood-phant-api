import { Entity, ManyToOne, Property } from '@mikro-orm/core';

import { BaseEntity } from 'src/common/entities';
import { User } from 'src/modules/users/entities/user.entity';

@Entity({ tableName: 'push_subscriptions' })
export class PushSubscription extends BaseEntity {
  @Property()
  endpoint!: string;

  @Property({ type: 'text' })
  keys!: string;

  @ManyToOne(() => User, { nullable: true })
  user?: User;
}
