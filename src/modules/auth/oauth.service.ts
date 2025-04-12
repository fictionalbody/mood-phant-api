import { Injectable } from '@nestjs/common';
import { OAuthUser } from './interfaces';
import { ROLES } from 'src/configs';
import { TokenService } from './token.service';
import { UsersService } from '../users/users.service';

@Injectable()
export class OAuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly tokenService: TokenService,
  ) {}

  async validateOAuthUser(oauthUser: OAuthUser) {
    let user = await this.usersService.findByEmail(oauthUser.email);

    if (!user) {
      user = await this.usersService.createUser({
        email: oauthUser.email,
        firstName: oauthUser.firstName,
        lastName: oauthUser.lastName,
        provider: oauthUser.provider,
        providerId: oauthUser.providerId,
        role: ROLES.USER,
      });
    }

    const tokens = this.tokenService.generateTokens({
      email: user.email,
      fullName: `${user.firstName} ${user.lastName}`,
      sub: user.id,
      role: user.role,
      provider: user.provider,
      providerId: user.providerId,
    });

    const hashedRefreshToken = await this.tokenService.hashRefreshToken(
      tokens.refresh_token,
    );
    await this.usersService.updateRefreshToken(user.id, hashedRefreshToken);

    return tokens;
  }
}
