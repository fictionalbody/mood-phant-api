import { OnboardingActivationResponseDto } from './onboarding-activation-response.dto';
import { OnboardingActivation } from '../entities/onboarding-activation.entity';
import { OnboardingActivationStatus } from '../interfaces/onboarding-activation-status.interface';

const buildEntity = (
  overrides: Partial<OnboardingActivation> = {},
): OnboardingActivation =>
  ({
    id: 'uuid-entity-1',
    email: 'test@example.com',
    status: OnboardingActivationStatus.CREATED,
    onboardingChoices: { goal: 'reduce stress' },
    paidAt: undefined,
    claimedAt: undefined,
    supersededAt: undefined,
    accessEmailSentAt: undefined,
    createdAt: new Date('2026-01-01T00:00:00Z'),
    updatedAt: new Date('2026-01-02T00:00:00Z'),
    ...overrides,
  }) as OnboardingActivation;

describe('OnboardingActivationResponseDto.fromEntity', () => {
  it('maps id to activationId', () => {
    const entity = buildEntity({ id: 'mapped-id' });
    const dto = OnboardingActivationResponseDto.fromEntity(entity);
    expect(dto.activationId).toBe('mapped-id');
  });

  it('maps all scalar fields correctly', () => {
    const paidAt = new Date('2026-02-01T00:00:00Z');
    const claimedAt = new Date('2026-02-02T00:00:00Z');
    const entity = buildEntity({
      email: 'mapped@example.com',
      status: OnboardingActivationStatus.PAID,
      paidAt,
      claimedAt,
    });

    const dto = OnboardingActivationResponseDto.fromEntity(entity);

    expect(dto.email).toBe('mapped@example.com');
    expect(dto.status).toBe(OnboardingActivationStatus.PAID);
    expect(dto.paidAt).toBe(paidAt);
    expect(dto.claimedAt).toBe(claimedAt);
    expect(dto.createdAt).toEqual(new Date('2026-01-01T00:00:00Z'));
    expect(dto.updatedAt).toEqual(new Date('2026-01-02T00:00:00Z'));
  });

  it('never exposes onboardingChoices in the response', () => {
    const entity = buildEntity({
      onboardingChoices: { secret: 'sensitive-snapshot' },
    });
    const dto = OnboardingActivationResponseDto.fromEntity(entity);
    expect(dto).not.toHaveProperty('onboardingChoices');
  });

  it('returns undefined for optional timestamp fields when not set', () => {
    const entity = buildEntity();
    const dto = OnboardingActivationResponseDto.fromEntity(entity);
    expect(dto.paidAt).toBeUndefined();
    expect(dto.claimedAt).toBeUndefined();
    expect(dto.supersededAt).toBeUndefined();
    expect(dto.accessEmailSentAt).toBeUndefined();
  });
});
