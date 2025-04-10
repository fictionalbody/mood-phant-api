import { Strategy, VerifyCallback } from 'passport-google-oauth20';

import { ConfigService } from '@nestjs/config';
import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';

export const getGoogleCallbackUrl = () => {
  const host = process.env.HOST || 'localhost';
  const port = process.env.PORT || '3000';
  const protocol = process.env.PROTOCOL || 'http';

  return `${protocol}://${host}:${port}/api/v1.0/auth/oauth/google/callback`;
};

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
    accessToken: string,
    refreshToken: string,
    profile: any,
    done: VerifyCallback,
  ): Promise<any> {
    const { name, emails, photos, id } = profile;

    console.log('--------------------------');
    console.log(profile);
    console.log(accessToken);
    console.log(refreshToken);
    console.log('--------------------------');

    const user = {
      email: emails[0].value,
      firstName: name.givenName,
      lastName: name.familyName,
      picture: photos[0].value,
      provider: 'google',
      googleId: id,
    };
    done(null, user);
  }
}
