import { Entity, ManyToOne } from '@mikro-orm/core';

import { BaseEntity } from 'src/common/entities';
import { User } from 'src/modules/users/entities/user.entity';
import { EmotionDict } from './emotion-dict.entity';

@Entity({ tableName: 'emotions' })
export class Emotion extends BaseEntity {
  @ManyToOne(() => User)
  user!: User;

  /**
   * FK column: emotionId (matches existing DB schema).
   * Named 'emotion' so joinColumnName() → 'emotionId' via naming strategy.
   */
  @ManyToOne(() => EmotionDict)
  emotion!: EmotionDict;
}
