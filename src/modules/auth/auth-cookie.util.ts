import { Response } from 'express';

import { JWT_REFRESH_CONFIG } from 'src/configs/jwt.config';

export function setRefreshTokenCookie(res: Response, token: string): void {
  res.cookie(JWT_REFRESH_CONFIG.cookieName, token, {
    httpOnly: true,
    secure: true,
    sameSite: 'none',
    maxAge: JWT_REFRESH_CONFIG.expiresIn,
  });
}
