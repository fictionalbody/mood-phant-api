export const AUTH_PROVIDERS = {
  GOOGLE: 'google',
  LOCAL: 'local',
} as const;

export type AuthProvider = (typeof AUTH_PROVIDERS)[keyof typeof AUTH_PROVIDERS];
