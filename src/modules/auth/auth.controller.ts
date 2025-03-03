import {
  Controller,
  Post,
  Body,
  Res,
  Req,
  Patch,
  UnauthorizedException,
  BadRequestException,
} from '@nestjs/common';
import { Response, Request } from 'express';
import { AuthService } from './auth.service';
import { RegisterUserDto } from './dto/register-user.dto';
import { JWT_REFRESH_CONFIG } from 'src/configs/jwt.config';
import { ApiBody } from '@nestjs/swagger';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  async register(@Body() body: RegisterUserDto, @Res() res: Response) {
    const { access_token, refresh_token } =
      await this.authService.register(body);

    this.setRefreshTokenCookie(res, refresh_token);

    return res.json({ access_token });
  }

  @Post('login')
  @ApiBody({
    schema: {
      type: 'object',
      properties: { email: { type: 'string' }, password: { type: 'string' } },
    },
  })
  async login(
    @Body() body: { email: string; password: string },
    @Res() res: Response,
  ) {
    const { access_token, refresh_token } = await this.authService.login(
      body.email,
      body.password,
    );
    this.setRefreshTokenCookie(res, refresh_token);
    return res.json({ access_token });
  }

  @Post('refresh')
  async refresh(@Req() req: Request, @Res() res: Response) {
    //TODO: Validate refresh token
    //if (!refreshToken) throw new UnauthorizedException('Refresh token missing');
    const refreshToken = req.cookies.refresh_token;
    const tokens = await this.authService.refreshTokens(refreshToken);

    this.setRefreshTokenCookie(res, tokens.refresh_token);
    return res.json({ access_token: tokens.access_token });
  }

  @Post('logout')
  async logout(@Req() req: Request, @Res() res: Response) {
    await this.authService.logout(req.cookies.refresh_token);

    res.clearCookie(JWT_REFRESH_CONFIG.cookieName, {
      httpOnly: true,
      secure: true,
      sameSite: 'strict',
    });
    return res.json({ message: 'Logged out successfully' });
  }

  @ApiBody({
    schema: { type: 'object', properties: { token: { type: 'string' } } },
  })
  @Post('verify-email')
  async verifyEmail(@Res() res: Response, @Body('token') token: string) {
    try {
      const { access_token, refresh_token } =
        await this.authService.verifyEmail(token);

      this.setRefreshTokenCookie(res, refresh_token);

      return res.json({ access_token });
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw new UnauthorizedException('Invalid token');
      }
      throw new BadRequestException('Invalid request');
    }
  }

  private setRefreshTokenCookie(res: Response, token: string) {
    res.cookie(JWT_REFRESH_CONFIG.cookieName, token, {
      httpOnly: true,
      secure: true,
      sameSite: 'strict',
      maxAge: JWT_REFRESH_CONFIG.expiresIn,
    });
  }
}
