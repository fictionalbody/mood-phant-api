import { Entity, ManyToOne, Property, Unique } from '@mikro-orm/core';

import { BaseEntity } from 'src/common/entities';
import { User } from 'src/modules/users/entities/user.entity';
import {
  OnboardingActivationStatus,
  OnboardingChoicesSnapshot,
} from '../interfaces/onboarding-activation-status.interface';

@Entity({ tableName: 'onboarding_activations' })
@Unique({ name: 'onboarding_activations_email_unique', properties: ['email'] })
export class OnboardingActivation extends BaseEntity {
  @Property()
  email!: string;

  @Property({ default: OnboardingActivationStatus.CREATED })
  status: OnboardingActivationStatus = OnboardingActivationStatus.CREATED;

  @Property({ type: 'jsonb' })
  onboardingChoices!: OnboardingChoicesSnapshot;

  @Property({ nullable: true })
  paidAt?: Date;

  @Property({ nullable: true })
  claimedAt?: Date;

  @Property({ nullable: true })
  supersededAt?: Date;

  @Property({ nullable: true })
  accessEmailSentAt?: Date;

  @ManyToOne(() => User, { nullable: true })
  user?: User;
}
