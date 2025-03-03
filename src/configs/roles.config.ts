export const ROLES = {
  ADMIN: 'admin',
  USER: 'user',
  USER_PREMIUM: 'user_premium',
  GUEST: 'guest',
} as const;

export type TRoles = (typeof ROLES)[keyof typeof ROLES];
