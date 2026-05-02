import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { EntityManager } from '@mikro-orm/postgresql';
import { InjectRepository } from '@mikro-orm/nestjs';
import { EntityRepository } from '@mikro-orm/core';

import { UsersService } from '../users/users.service';
import { OnboardingActivation } from './entities/onboarding-activation.entity';
import { CreateOnboardingActivationDto } from './dto/create-onboarding-activation.dto';
import { OnboardingActivationResponseDto } from './dto/onboarding-activation-response.dto';
import { OnboardingActivationStatus } from './interfaces/onboarding-activation-status.interface';

@Injectable()
export class OnboardingActivationsService {
  constructor(
    @InjectRepository(OnboardingActivation)
    private readonly activationRepo: EntityRepository<OnboardingActivation>,
    private readonly em: EntityManager,
    private readonly usersService: UsersService,
  ) {}

  private normalizeEmail(email: string): string {
    return email.trim().toLowerCase();
  }

  async create(
    dto: CreateOnboardingActivationDto,
  ): Promise<OnboardingActivationResponseDto> {
    const email = this.normalizeEmail(dto.email);

    const existingUser = await this.usersService.findByEmail(email);
    if (existingUser) {
      throw new ConflictException({
        code: 'email_already_exists',
        message: 'Email already exists',
      });
    }

    const activation = this.activationRepo.create({
      email,
      status: OnboardingActivationStatus.CREATED,
      onboardingChoices: dto.onboardingChoices,
    });

    await this.em.flush();

    return OnboardingActivationResponseDto.fromEntity(activation);
  }

  async findStatus(id: string): Promise<OnboardingActivationResponseDto> {
    const activation = await this.activationRepo.findOne({ id });

    if (!activation) {
      throw new NotFoundException('Onboarding activation not found');
    }

    return OnboardingActivationResponseDto.fromEntity(activation);
  }
}
