import * as bcrypt from 'bcryptjs';

import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JWT_CONFIG, JWT_REFRESH_CONFIG } from 'src/configs/jwt.config';

import { ConfigService } from '@nestjs/config';
import { EMAIL_VERIFICATION } from 'src/configs/email-verif.config';
import { JwtPayload } from './interfaces';
import { JwtService } from '@nestjs/jwt';

@Injectable()
export class TokenService {
  constructor(
    private readonly jwtService: JwtService,
    private configService: ConfigService,
  ) {}

  generateTokens(payload: JwtPayload) {
    const access_token = this.jwtService.sign(payload, {
      secret: this.configService.get('JWT_ACCESS_SECRET'),
      expiresIn: JWT_CONFIG.expiresIn,
    });

    const refresh_token = this.jwtService.sign(payload, {
      secret: this.configService.get('JWT_REFRESH_SECRET'),
      expiresIn: JWT_REFRESH_CONFIG.expiresIn,
    });

    return { access_token, refresh_token };
  }

  validateRefreshToken(token: string) {
    try {
      return this.jwtService.verify(token, {
        secret: this.configService.get('JWT_REFRESH_SECRET'),
      });
    } catch (error) {
      throw new UnauthorizedException('Invalid refresh token');
    }
  }

  async hashRefreshToken(token: string): Promise<string> {
    return bcrypt.hash(
      token,
      this.configService.get<number>('BCRYPT_SALT_ROUNDS', 10),
    );
  }

  async compareRefreshToken(token: string, hash: string): Promise<boolean> {
    return bcrypt.compare(token, hash);
  }

  generateVerificationToken(email: string) {
    return this.jwtService.sign(
      { email },
      {
        secret: this.configService.get('TOKEN_EMAIL_SECRET'),
        expiresIn: EMAIL_VERIFICATION.expiresIn,
      },
    );
  }

  verifyVerificationToken(token: string): { email: string } {
    return this.jwtService.verify(token, {
      secret: this.configService.get('TOKEN_EMAIL_SECRET'),
    });
  }
}
