import { Entity, ManyToOne, Property } from '@mikro-orm/core';

import { BaseEntity } from 'src/common/entities';
import { User } from 'src/modules/users/entities/user.entity';

@Entity({ tableName: 'thoughts' })
export class Thought extends BaseEntity {
  @Property({ type: 'text' })
  content!: string;

  @ManyToOne(() => User)
  user!: User;
}
