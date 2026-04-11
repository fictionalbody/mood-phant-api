import { Entity, Opt, Property } from '@mikro-orm/core';

import { BaseEntity } from 'src/common/entities';

@Entity({ tableName: 'otps' })
export class Otp extends BaseEntity {
  @Property()
  email!: string;

  @Property()
  code!: string;

  @Property({ type: 'integer', default: 0 })
  attempts: Opt<number> = 0;

  @Property({ type: 'Date' })
  expiresAt!: Date;
}
