import { Collection, Entity, OneToMany, Property } from '@mikro-orm/core';

import { BaseDictEntity } from 'src/common/entities';
import { Emotion } from './emotion.entity';

@Entity({ tableName: 'emotions_dict' })
export class EmotionDict extends BaseDictEntity {
  @Property({ unique: true })
  name!: string;

  @OneToMany(() => Emotion, (e) => e.emotion)
  emotions = new Collection<Emotion>(this);
}
