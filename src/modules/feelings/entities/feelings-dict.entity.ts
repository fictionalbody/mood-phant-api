import { Collection, Entity, OneToMany, Property } from '@mikro-orm/core';

import { BaseDictEntity } from 'src/common/entities';
import { Feeling } from './feeling.entity';

@Entity({ tableName: 'feelings_dict' })
export class FeelingDict extends BaseDictEntity {
  @Property({ unique: true })
  name!: string;

  @Property({ type: 'integer', default: 0 })
  score: number = 0;

  @OneToMany(() => Feeling, (f) => f.feeling)
  feelings = new Collection<Feeling>(this);
}
