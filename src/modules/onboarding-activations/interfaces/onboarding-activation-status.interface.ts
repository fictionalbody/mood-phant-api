export enum OnboardingActivationStatus {
  CREATED = 'created',
  PAID = 'paid',
  CLAIMED = 'claimed',
  SUPERSEDED = 'superseded',
}

export type OnboardingChoicesSnapshot = Record<string, unknown>;
