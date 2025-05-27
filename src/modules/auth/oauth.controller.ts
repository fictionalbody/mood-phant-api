import {
  BadRequestException,
  Controller,
  Get,
  Query,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Response } from 'express';
import { OAuthService } from './oauth.service';
import { ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Public, SkipUserThrottle } from 'src/common/decorators';
import { OAuthRequest } from './interfaces';
import { ConfigService } from '@nestjs/config';
import { JWT_REFRESH_CONFIG, OAUTH_CONFIG } from 'src/configs';

@ApiTags('OAuth')
@SkipUserThrottle()
@Controller('auth/oauth')
export class OAuthController {
  constructor(
    private oauthService: OAuthService,
    private configService: ConfigService,
  ) {}

  @Public()
  @ApiOperation({
    summary: 'Initialize Google OAuth',
    description:
      'Stores the frontend redirect URI in a secure cookie and initiates Google OAuth login flow.',
  })
  @ApiQuery({ name: 'redirect_uri', type: String, required: true })
  @ApiResponse({ status: 302, description: 'Redirects to Google login page' })
  @ApiResponse({ status: 400, description: 'Invalid redirect URI' })
  @Get('google/init')
  async googleInit(
    @Query() { redirect_uri }: { redirect_uri: string },
    @Res() res: Response,
  ) {
    const redirectUri = redirect_uri?.toString();

    if (!redirectUri || !this.isAllowedRedirect(redirectUri)) {
      throw new BadRequestException('Invalid redirect URI');
    }

    res.cookie(OAUTH_CONFIG.nameCallbackRedirectUri, redirectUri, {
      httpOnly: true,
      secure: true,
      sameSite: 'none',
    });

    return res.redirect('/api/v1.0/auth/oauth/google');
  }

  @Public()
  @ApiOperation({
    summary: 'Redirect to Google OAuth',
    description:
      'Intermediate endpoint that triggers the Google OAuth authentication flow using Passport strategy.',
  })
  @UseGuards(AuthGuard('google'))
  @Get('google')
  async googleLogin() {}

  @ApiOperation({
    summary: 'Google OAuth Callback',
    description:
      'Handles the OAuth callback from Google, issues access and refresh tokens, stores refresh token in a cookie, and redirects the user back to the frontend.',
  })
  @Public()
  @ApiResponse({
    status: 302,
    description: 'Redirects to frontend with access token',
  })
  @ApiResponse({ status: 400, description: 'Invalid or missing redirect URI' })
  @UseGuards(AuthGuard('google'))
  @Get('google/callback')
  async googleCallback(@Req() req: OAuthRequest, @Res() res: Response) {
    const { access_token, refresh_token } =
      await this.oauthService.validateOAuthUser(req.user);

    this.setRefreshTokenCookie(res, refresh_token);

    const redirectUri = req.cookies?.[OAUTH_CONFIG.nameCallbackRedirectUri];
    res.clearCookie(OAUTH_CONFIG.nameCallbackRedirectUri);

    if (!redirectUri || !this.isAllowedRedirect(redirectUri)) {
      throw new BadRequestException('Invalid redirect URI');
    }

    const finalRedirect = `${redirectUri}?token=${access_token}`;
    return res.redirect(finalRedirect);
  }

  private isAllowedRedirect(uri: string): boolean {
    const allowed = (
      this.configService.get<string>('ALLOWED_REDIRECT_URIS') || ''
    ).split(',');
    return allowed.includes(uri);
  }

  private setRefreshTokenCookie(res: Response, token: string) {
    res.cookie(JWT_REFRESH_CONFIG.cookieName, token, {
      httpOnly: true,
      secure: true,
      sameSite: 'none',
      maxAge: JWT_REFRESH_CONFIG.expiresIn,
    });
  }
}
