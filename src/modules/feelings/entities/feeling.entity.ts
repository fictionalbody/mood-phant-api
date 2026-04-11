import { Entity, ManyToOne } from '@mikro-orm/core';

import { BaseEntity } from 'src/common/entities';
import { User } from 'src/modules/users/entities/user.entity';
import { FeelingDict } from './feelings-dict.entity';

@Entity({ tableName: 'feelings' })
export class Feeling extends BaseEntity {
  @ManyToOne(() => User)
  user!: User;

  /**
   * FK column: feelingId (matches existing DB schema).
   * Named 'feeling' so joinColumnName() → 'feelingId' via naming strategy.
   */
  @ManyToOne(() => FeelingDict)
  feeling!: FeelingDict;
}
