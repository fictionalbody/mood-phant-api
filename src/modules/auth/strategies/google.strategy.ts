import { Injectable, UnauthorizedException } from '@nestjs/common';
import { Profile, Strategy, VerifyCallback } from 'passport-google-oauth20';

import { AUTH_PROVIDERS } from 'src/common/constants';
import { ConfigService } from '@nestjs/config';
import { OAuthUser } from '../interfaces';
import { PassportStrategy } from '@nestjs/passport';

export const getGoogleCallbackUrl = () =>
  process.env.API_PUBLIC_URL + 'api/v1.0/auth/oauth/google/callback';

@Injectable()
export class GoogleStrategy extends PassportStrategy(Strategy, 'google') {
  constructor(configService: ConfigService) {
    super({
      clientID: configService.get('OATH_GOOGLE_CLIENT_ID') || '',
      clientSecret: configService.get('OAUTH_GOOGLE_CLIENT_SECRET') || '',
      callbackURL: getGoogleCallbackUrl(),
      scope: ['email', 'profile'],
    });
  }

  async validate(
    _accessToken: string,
    _refreshToken: string,
    profile: Profile,
    done: VerifyCallback,
  ): Promise<any> {
    const { name, emails, id } = profile;

    const emailObj = emails?.[0];

    if (!emailObj?.value || !emailObj.verified) {
      return done(new UnauthorizedException('Email is not verified'));
    }

    const user: OAuthUser = {
      email: emailObj.value,
      firstName: name?.givenName || 'Unknown',
      lastName: name?.familyName || 'User',
      provider: AUTH_PROVIDERS.GOOGLE,
      providerId: id,
    };
    done(null, user);
  }
}
