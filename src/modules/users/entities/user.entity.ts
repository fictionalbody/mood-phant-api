import { Collection, Entity, OneToMany, Property } from '@mikro-orm/core';

import { AUTH_PROVIDERS, AuthProvider } from 'src/common/constants';
import { BaseEntity } from 'src/common/entities';
import { ROLES, TRoles } from 'src/configs/roles.config';

import { Emotion } from 'src/modules/emotions/entities/emotion.entity';
import { Feeling } from 'src/modules/feelings/entities';
import { Mood } from 'src/modules/moods/entities/mood.entity';
import { Subscriber } from 'src/modules/subscribers/entities/subscriber.entity';
import { Thought } from 'src/modules/thoughts/entities/thought.entity';

@Entity({ tableName: 'users' })
export class User extends BaseEntity {
  @Property({ default: ROLES.GUEST })
  role: TRoles = ROLES.GUEST;

  @Property({ nullable: true })
  firstName?: string;

  @Property({ nullable: true })
  lastName?: string;

  @Property({ nullable: true })
  password?: string;

  @Property()
  email!: string;

  @Property({ nullable: true })
  refreshToken?: string;

  @Property({ default: AUTH_PROVIDERS.LOCAL })
  provider: AuthProvider = AUTH_PROVIDERS.LOCAL;

  @Property({ nullable: true })
  providerId?: string;

  @OneToMany(() => Mood, (mood) => mood.user)
  moods = new Collection<Mood>(this);

  @OneToMany(() => Emotion, (emotion) => emotion.user)
  emotions = new Collection<Emotion>(this);

  @OneToMany(() => Feeling, (feeling) => feeling.user)
  feelings = new Collection<Feeling>(this);

  @OneToMany(() => Thought, (thought) => thought.user)
  thoughts = new Collection<Thought>(this);

  @OneToMany(() => Subscriber, (subscriber) => subscriber.user)
  subscribers = new Collection<Subscriber>(this);
}
