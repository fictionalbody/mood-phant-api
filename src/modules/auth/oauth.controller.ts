import { Controller, Get, Req, Res, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Response, Request } from 'express';
import { OAuthService } from './oauth.service';
import { ApiTags } from '@nestjs/swagger';
import { Public } from 'src/common/decorators';

@ApiTags('OAuth')
@Controller('auth/oauth')
export class OAuthController {
  constructor(private oauthService: OAuthService) {}
  @Public()
  @Get('google')
  @UseGuards(AuthGuard('google'))
  async googleLogin() {}

  @Public()
  @Get('google/callback')
  @UseGuards(AuthGuard('google'))
  async googleCallback(@Req() req: Request, @Res() res: Response) {
    res.json(req.user);
    //     const { access_token, refresh_token } =
    //       await this.authService.validateOAuthLogin(req.user);

    //     res.cookie(JWT_REFRESH_CONFIG.cookieName, refresh_token, {
    //       httpOnly: true,
    //       secure: true,
    //       sameSite: 'none',
    //       maxAge: JWT_REFRESH_CONFIG.expiresIn,
    //     });

    //     return res.redirect(
    //       `${process.env.AUTH_SUCCESS_REDIRECT}?token=${access_token}`,
    //     );
  }
}
