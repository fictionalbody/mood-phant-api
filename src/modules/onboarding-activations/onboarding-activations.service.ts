import {
  BadRequestException,
  ConflictException,
  GoneException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';

import { EntityManager } from '@mikro-orm/postgresql';
import { InjectRepository } from '@mikro-orm/nestjs';
import {
  EntityRepository,
  UniqueConstraintViolationException,
} from '@mikro-orm/core';

import { AUTH_PROVIDERS } from 'src/common/constants';
import { AuthUser } from 'src/common/interfaces';
import { ROLES } from 'src/configs/roles.config';
import { AuthService } from '../auth/auth.service';
import { EmailService } from '../notification/email.service';
import { User } from '../users/entities/user.entity';
import { UsersService } from '../users/users.service';
import { OnboardingActivation } from './entities/onboarding-activation.entity';
import { CreateOnboardingActivationDto } from './dto/create-onboarding-activation.dto';
import { OnboardingActivationResponseDto } from './dto/onboarding-activation-response.dto';
import {
  OnboardingActivationStatus,
  OnboardingChoicesSnapshot,
} from './interfaces/onboarding-activation-status.interface';

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

interface PaidActivationResult {
  user: User;
  isNewUser: boolean;
}

type ClaimableActivation = OnboardingActivation & {
  user: User;
  paidAt: Date;
};

@Injectable()
export class OnboardingActivationsService {
  private readonly logger = new Logger(OnboardingActivationsService.name);

  constructor(
    @InjectRepository(OnboardingActivation)
    private readonly activationRepo: EntityRepository<OnboardingActivation>,
    private readonly em: EntityManager,
    private readonly usersService: UsersService,
    private readonly authService: AuthService,
    private readonly emailService: EmailService,
  ) {}

  private normalizeEmail(email: string): string {
    return email.trim().toLowerCase();
  }

  async create(
    dto: CreateOnboardingActivationDto,
  ): Promise<OnboardingActivationResponseDto> {
    const email = this.normalizeEmail(dto.email);
    const { onboardingChoices } = dto;

    const existingUser = await this.usersService.findByEmail(email);
    if (existingUser) {
      throw new ConflictException({
        code: 'email_already_exists',
        message: 'Email already exists',
      });
    }

    try {
      return await this.em.transactional(async (tem) =>
        this.upsertCreatedActivationInTransaction(
          tem,
          email,
          onboardingChoices,
        ),
      );
    } catch (error: unknown) {
      if (!this.isUniqueConstraintViolation(error)) {
        throw error;
      }
      return this.em.transactional(async (tem) =>
        this.finishUpsertAfterConcurrentInsert(
          tem,
          email,
          onboardingChoices,
          error,
        ),
      );
    }
  }

  private activationRepository(
    tem: EntityManager,
  ): EntityRepository<OnboardingActivation> {
    return tem.getRepository(OnboardingActivation);
  }

  private isUniqueConstraintViolation(
    error: unknown,
  ): error is UniqueConstraintViolationException {
    return error instanceof UniqueConstraintViolationException;
  }

  private async finishUpsertAfterConcurrentInsert(
    tem: EntityManager,
    email: string,
    onboardingChoices: OnboardingChoicesSnapshot,
    uniqueViolation: UniqueConstraintViolationException,
  ): Promise<OnboardingActivationResponseDto> {
    const activation = await this.activationRepository(tem).findOne({ email });

    if (!activation) {
      throw uniqueViolation;
    }

    return this.applyChoicesUpdateToCreatedActivation(
      activation,
      onboardingChoices,
      tem,
    );
  }

  private async upsertCreatedActivationInTransaction(
    tem: EntityManager,
    email: string,
    onboardingChoices: OnboardingChoicesSnapshot,
  ): Promise<OnboardingActivationResponseDto> {
    const repo = this.activationRepository(tem);
    const existing = await repo.findOne({ email });

    if (existing) {
      return this.applyChoicesUpdateToCreatedActivation(
        existing,
        onboardingChoices,
        tem,
      );
    }

    const activation = repo.create({
      email,
      status: OnboardingActivationStatus.CREATED,
      onboardingChoices,
    });
    await tem.flush();

    return OnboardingActivationResponseDto.fromEntity(activation);
  }

  private async applyChoicesUpdateToCreatedActivation(
    activation: OnboardingActivation,
    onboardingChoices: OnboardingChoicesSnapshot,
    tem: EntityManager,
  ): Promise<OnboardingActivationResponseDto> {
    if (activation.status !== OnboardingActivationStatus.CREATED) {
      throw new ConflictException({
        code: 'activation_not_mutable',
        message: 'Onboarding activation cannot be updated in its current state',
      });
    }

    activation.onboardingChoices = onboardingChoices;
    await tem.flush();

    return OnboardingActivationResponseDto.fromEntity(activation);
  }

  async findStatus(id: string): Promise<OnboardingActivationResponseDto> {
    const activation = await this.activationRepo.findOne({ id });

    if (!activation) {
      throw new NotFoundException('Onboarding activation not found');
    }

    return OnboardingActivationResponseDto.fromEntity(activation);
  }

  async markPaidFromSubscription(
    activationId: string,
  ): Promise<PaidActivationResult | null> {
    const activation = await this.findActivationWithUser(activationId);

    if (!activation) {
      return this.skipPaidActivation(
        activationId,
        'not found — manual reconciliation needed',
      );
    }

    if (this.isPaidAndLinked(activation)) {
      return { user: activation.user, isNewUser: false };
    }

    if (activation.status !== OnboardingActivationStatus.CREATED) {
      return this.skipPaidActivation(
        activationId,
        `is ${activation.status} — skipping`,
      );
    }

    const existingUser = await this.usersService.findByEmail(activation.email);
    if (existingUser) {
      return this.skipPaidActivation(
        activationId,
        `email ${activation.email} already has a registered account — manual reconciliation needed`,
      );
    }

    const user = await this.createPaidOnboardingUser(activation.email);
    this.markActivationPaid(activation, user);
    await this.em.flush();

    return { user, isNewUser: true };
  }

  async trySendAndMarkActivationEmail(activationId: string): Promise<void> {
    const activation = await this.activationRepo.findOne({ id: activationId });
    if (!this.shouldSendActivationEmail(activation)) return;

    try {
      await this.emailService.sendSubscriptionActivatedEmail(activation.email);
      activation.accessEmailSentAt = new Date();
      await this.em.flush();
    } catch (error) {
      this.logger.error(
        `[PAID_ONBOARDING] Failed to send activation email to ${activation.email}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  async createAuthSession(
    id: string,
  ): Promise<{ access_token: string; refresh_token: string }> {
    const activation = await this.findActivationWithUser(id);

    if (!activation) {
      throw new NotFoundException('Activation not found');
    }

    this.assertCanCreateAuthSession(activation);

    const tokens = await this.authService.issueTokens(
      this.toAuthUser(activation.user),
    );

    activation.status = OnboardingActivationStatus.CLAIMED;
    activation.claimedAt = new Date();
    await this.em.flush();

    return tokens;
  }

  private findActivationWithUser(
    id: string,
  ): Promise<OnboardingActivation | null> {
    return this.activationRepo.findOne({ id }, { populate: ['user'] });
  }

  private isPaidAndLinked(
    activation: OnboardingActivation,
  ): activation is OnboardingActivation & { user: User } {
    return (
      activation.status === OnboardingActivationStatus.PAID && !!activation.user
    );
  }

  private skipPaidActivation(
    activationId: string,
    reason: string,
  ): PaidActivationResult | null {
    this.logger.warn(`[PAID_ONBOARDING] Activation ${activationId} ${reason}`);
    return null;
  }

  private createPaidOnboardingUser(email: string): Promise<User> {
    return this.usersService.createUser({
      email,
      firstName: '',
      lastName: '',
      role: ROLES.USER_PREMIUM,
      provider: AUTH_PROVIDERS.LOCAL,
    });
  }

  private markActivationPaid(
    activation: OnboardingActivation,
    user: User,
  ): void {
    activation.user = user;
    activation.status = OnboardingActivationStatus.PAID;
    activation.paidAt = new Date();
  }

  private shouldSendActivationEmail(
    activation: OnboardingActivation | null,
  ): activation is OnboardingActivation {
    return !!activation && !activation.accessEmailSentAt;
  }

  private assertCanCreateAuthSession(
    activation: OnboardingActivation,
  ): asserts activation is ClaimableActivation {
    if (activation.status === OnboardingActivationStatus.CLAIMED) {
      throw new ConflictException({
        code: 'activation_already_claimed',
        message: 'Activation has already been claimed',
      });
    }

    if (activation.status !== OnboardingActivationStatus.PAID) {
      throw new BadRequestException({
        code: 'activation_not_paid',
        message: 'Activation is not in paid state',
      });
    }

    if (!activation.user) {
      throw new BadRequestException({
        code: 'activation_no_user',
        message: 'No user is linked to this activation',
      });
    }

    if (!activation.paidAt) {
      throw new BadRequestException({
        code: 'activation_no_paid_at',
        message: 'Activation has no payment timestamp',
      });
    }

    if (Date.now() - activation.paidAt.getTime() > ONE_DAY_MS) {
      throw new GoneException({
        code: 'activation_expired',
        message: 'Activation claim window has expired (1 day after payment)',
      });
    }
  }

  private toAuthUser(user: User): AuthUser {
    return {
      id: user.id,
      email: user.email,
      fullName: `${user.firstName ?? ''} ${user.lastName ?? ''}`.trim(),
      role: user.role,
      provider: user.provider,
      providerId: user.providerId,
    };
  }
}
