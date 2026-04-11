import { Entity, ManyToOne, Property } from '@mikro-orm/core';

import { BaseEntity } from 'src/common/entities';
import { User } from 'src/modules/users/entities/user.entity';

@Entity({ tableName: 'moods' })
export class Mood extends BaseEntity {
  @Property({ type: 'integer' })
  rating!: number;

  @ManyToOne(() => User)
  user!: User;
}
