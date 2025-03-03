export const JWT_CONFIG = {
  expiresIn: 1 * 60 * 60 * 1000,
} as const;

export const JWT_REFRESH_CONFIG = {
  expiresIn: 14 * 24 * 60 * 60 * 1000,
  cookieName: 'refresh_token',
} as const;
