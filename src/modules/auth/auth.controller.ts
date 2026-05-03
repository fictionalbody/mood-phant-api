import {
  Controller,
  Post,
  Body,
  Res,
  Req,
  UnauthorizedException,
  BadRequestException,
  UseGuards,
  Patch,
} from '@nestjs/common';
import { Response, Request } from 'express';
import { AuthService } from './auth.service';
import { RegisterUserDto } from './dto/register-user.dto';
import { JWT_REFRESH_CONFIG } from 'src/configs/jwt.config';
import {
  ApiBearerAuth,
  ApiBody,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { LocalAuthGuard } from 'src/common/guards';
import { HttpRequest } from 'src/common/interfaces';
import {
  ApiTimezoneHeader,
  Public,
  SkipUserThrottle,
} from 'src/common/decorators';
import { LoginUserDto } from './dto/login-user.dto';
import { AuthResponseDto } from './dto/auth-response.dto';
import { RefreshResponseDto } from './dto/refresh-response.dto';
import { UpdatePasswordDto } from './dto/update-password.dto';
import { setRefreshTokenCookie } from './auth-cookie.util';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @SkipUserThrottle()
  @ApiOperation({ operationId: 'register' })
  @ApiOkResponse({ type: AuthResponseDto })
  @Post('register')
  async register(@Body() body: RegisterUserDto, @Res() res: Response) {
    const { access_token, refresh_token } =
      await this.authService.register(body);

    setRefreshTokenCookie(res, refresh_token);

    return res.json({ access_token });
  }

  @ApiOperation({ operationId: 'login' })
  @Public()
  @SkipUserThrottle()
  @UseGuards(LocalAuthGuard)
  @ApiOkResponse({ type: AuthResponseDto })
  @Post('login')
  async login(
    @Req() req: HttpRequest,
    @Body() body: LoginUserDto,
    @Res() res: Response,
  ) {
    const { access_token, refresh_token } = await this.authService.login(
      req.user,
    );

    setRefreshTokenCookie(res, refresh_token);
    return res.json({ access_token });
  }

  @ApiOperation({ operationId: 'refreshToken' })
  @ApiOkResponse({ type: RefreshResponseDto })
  @Public()
  @SkipUserThrottle()
  @Post('refresh')
  async refresh(@Req() req: Request, @Res() res: Response) {
    const rawRefreshToken = req.cookies[
      JWT_REFRESH_CONFIG.cookieName
    ] as unknown;
    const refreshToken =
      typeof rawRefreshToken === 'string' ? rawRefreshToken : undefined;

    if (!refreshToken) throw new UnauthorizedException('Refresh token missing');

    const tokens = await this.authService.refreshTokens(refreshToken);

    setRefreshTokenCookie(res, tokens.refresh_token);
    return res.json({ access_token: tokens.access_token });
  }

  @ApiOperation({ operationId: 'logout' })
  @Post('logout')
  async logout(@Req() req: Request, @Res() res: Response) {
    const rawRefreshToken = req.cookies[
      JWT_REFRESH_CONFIG.cookieName
    ] as unknown;
    const refreshToken =
      typeof rawRefreshToken === 'string' ? rawRefreshToken : undefined;

    await this.authService.logout(refreshToken ?? '');

    res.clearCookie(JWT_REFRESH_CONFIG.cookieName, {
      httpOnly: true,
      secure: true,
      sameSite: 'none',
    });
    return res.json({ message: 'Logged out successfully' });
  }

  @ApiOperation({ operationId: 'verifyEmail' })
  @ApiBody({
    schema: { type: 'object', properties: { token: { type: 'string' } } },
  })
  @Public()
  @SkipUserThrottle()
  @ApiOkResponse({ type: AuthResponseDto })
  @Post('verify-email')
  async verifyEmail(@Res() res: Response, @Body('token') token: string) {
    try {
      const { access_token, refresh_token } =
        await this.authService.verifyEmail(token);

      setRefreshTokenCookie(res, refresh_token);

      return res.json({ access_token });
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw new UnauthorizedException('Invalid token');
      }
      throw new BadRequestException('Invalid request');
    }
  }

  @ApiBearerAuth()
  @ApiTimezoneHeader()
  @ApiOperation({ operationId: 'updatePassword' })
  @ApiOkResponse({ type: AuthResponseDto })
  @Patch('update-password')
  async updatePassword(
    @Req() { user }: HttpRequest,
    @Body() body: UpdatePasswordDto,
    @Res() res: Response,
  ) {
    const tokens = await this.authService.updatePassword(user, body);

    setRefreshTokenCookie(res, tokens.refresh_token);

    return res.json({ access_token: tokens.access_token });
  }
}
