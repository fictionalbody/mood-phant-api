import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { TokenService } from './token.service';
import { UsersService } from '../users/users.service';

@Injectable()
export class OAuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly tokenService: TokenService,
  ) {}

  async validateOAuthLogin(
    profile: any,
  ): Promise<{ access_token: string; refresh_token: string }> {
    // let user = await this.usersService.findByEmail(profile.email);

    // if (!user) {
    //   user = await this.usersService.createFromOAuth(profile);
    // }

    // const tokens = this.tokenService.generateTokens({
    //   email: user.email,
    //   fullName: `${user.firstName} ${user.lastName}`,
    //   sub: user.id,
    //   role: user.role,
    // });

    // const hashedRefreshToken = await this.tokenService.hashRefreshToken(tokens.refresh_token);
    // await this.usersService.updateRefreshToken(user.id, hashedRefreshToken);

    return profile;
  }
}
