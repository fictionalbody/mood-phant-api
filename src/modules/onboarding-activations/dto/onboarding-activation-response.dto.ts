import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { OnboardingActivationStatus } from '../interfaces/onboarding-activation-status.interface';
import { OnboardingActivation } from '../entities/onboarding-activation.entity';

export class OnboardingActivationResponseDto {
  @ApiProperty()
  activationId: string;

  @ApiProperty()
  email: string;

  @ApiProperty({ enum: OnboardingActivationStatus })
  status: OnboardingActivationStatus;

  @ApiPropertyOptional()
  paidAt?: Date;

  @ApiPropertyOptional()
  claimedAt?: Date;

  @ApiPropertyOptional()
  supersededAt?: Date;

  @ApiPropertyOptional()
  accessEmailSentAt?: Date;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;

  static fromEntity(
    activation: OnboardingActivation,
  ): OnboardingActivationResponseDto {
    const dto = new OnboardingActivationResponseDto();
    dto.activationId = activation.id;
    dto.email = activation.email;
    dto.status = activation.status;
    dto.paidAt = activation.paidAt;
    dto.claimedAt = activation.claimedAt;
    dto.supersededAt = activation.supersededAt;
    dto.accessEmailSentAt = activation.accessEmailSentAt;
    dto.createdAt = activation.createdAt;
    dto.updatedAt = activation.updatedAt;
    return dto;
  }
}
