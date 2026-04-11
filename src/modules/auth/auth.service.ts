import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';

import { AUTH_PROVIDERS } from 'src/common/constants';
import { AuthUser } from 'src/common/interfaces';
import { EmailService } from '../notification/email.service';
import { PasswordService } from './password.service';
import { ROLES } from 'src/configs/roles.config';
import { RegisterUserDto } from './dto/register-user.dto';
import { TokenService } from './token.service';
import { UpdatePasswordDto } from './dto/update-password.dto';
import { UsersService } from '../users/users.service';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly passwordService: PasswordService,
    private readonly tokenService: TokenService,
    private readonly emailService: EmailService,
  ) {}

  async updatePassword(
    user: AuthUser,
    updatePasswordDto: UpdatePasswordDto,
    // timezone: string,
  ) {
    const { currentPassword, newPassword } = updatePasswordDto;

    const userEntity = await this.usersService.findOne(user.id);
    if (!userEntity) {
      throw new UnauthorizedException('User not found');
    }

    //TODO: ADD Field updatedAt for password update
    // const { dayStart, dayEnd } = DateHelper.????(
    //   new Date(),
    //   timezone,
    // );
    // const updatedAt = DateHelper.dayjs(
    //   DateHelper.getZoneDate(userEntity.updatedAt, timezone),
    // );
    // if (updatedAt.isAfter(dayStart) && updatedAt.isBefore(dayEnd)) {
    //   throw new BadRequestException(
    //     'Password can be updated only once per day',
    //   );
    // }
    if (userEntity.provider !== AUTH_PROVIDERS.LOCAL) {
      throw new BadRequestException(
        'Password update is allowed only for local users',
      );
    }

    if (!userEntity.password) {
      throw new BadRequestException('User has no password set');
    }

    const isPasswordValid = await this.passwordService.comparePasswords(
      currentPassword,
      userEntity.password,
    );
    if (!isPasswordValid) {
      throw new BadRequestException('Current password is incorrect');
    }

    const hashedNewPassword =
      await this.passwordService.hashPassword(newPassword);
    await this.usersService.updatePassword(user.id, hashedNewPassword);

    return this.issueTokens({
      id: userEntity.id,
      email: userEntity.email,
      fullName: `${userEntity.firstName} ${userEntity.lastName}`,
      role: userEntity.role,
      provider: userEntity.provider,
      providerId: userEntity.providerId,
    });
  }

  async register(
    registerUser: RegisterUserDto,
  ): Promise<{ access_token: string; refresh_token: string }> {
    const existingUser = await this.usersService.findByEmail(
      registerUser.email,
    );

    const hashedPassword = await this.passwordService.hashPassword(
      registerUser.password,
    );

    let user;

    if (existingUser && !existingUser.password) {
      await this.usersService.update(existingUser.id, {
        firstName: registerUser.firstName,
        lastName: registerUser.lastName,
      });
      await this.usersService.updatePassword(existingUser.id, hashedPassword);
      user = (await this.usersService.findOne(existingUser.id))!;
    } else if (existingUser) {
      throw new UnauthorizedException('User already exists');
    } else {
      user = await this.usersService.createUser({
        email: registerUser.email,
        firstName: registerUser.firstName,
        lastName: registerUser.lastName,
        password: hashedPassword,
        role: ROLES.GUEST,
        provider: AUTH_PROVIDERS.LOCAL,
      });
    }

    const verificationToken = this.tokenService.generateVerificationToken(
      user.email,
    );
    await this.emailService.sendVerificationEmail(
      user.email,
      verificationToken,
      registerUser.confirmUrl,
    );

    return this.issueTokens({
      id: user.id,
      email: user.email,
      fullName: `${user.firstName} ${user.lastName}`,
      role: user.role,
      provider: user.provider,
      providerId: user.providerId,
    });
  }

  async validateUser(
    email: string,
    password: string,
  ): Promise<AuthUser | null> {
    const user = await this.usersService.findByEmail(email);
    if (!user || user.provider !== AUTH_PROVIDERS.LOCAL || !user.password) {
      return null;
    }

    const isPasswordValid = await this.passwordService.comparePasswords(
      password,
      user.password,
    );
    if (!isPasswordValid) return null;

    return {
      id: user.id,
      fullName: `${user.firstName} ${user.lastName}`,
      email: user.email,
      role: user.role,
      provider: user.provider,
      providerId: user.providerId,
    };
  }
  async login(
    user: AuthUser,
  ): Promise<{ access_token: string; refresh_token: string }> {
    return this.issueTokens(user);
  }

  async logout(refreshToken: string): Promise<void> {
    if (!refreshToken) return;

    try {
      const decoded = this.tokenService.validateRefreshToken(refreshToken);
      await this.usersService.updateRefreshToken(decoded.sub, undefined);
    } catch (error) {
      console.warn('Invalid refresh token on logout');
    }
  }

  async refreshTokens(
    refreshToken: string,
  ): Promise<{ access_token: string; refresh_token: string }> {
    const decoded = this.tokenService.validateRefreshToken(refreshToken);
    const user = await this.usersService.findOne(decoded.sub);
    if (!user) throw new UnauthorizedException('User not found');

    if (!user.refreshToken) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const isValid = await this.tokenService.compareRefreshToken(
      refreshToken,
      user.refreshToken,
    );
    if (!isValid) throw new UnauthorizedException('Invalid refresh token');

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

  async issueTokens(user: AuthUser) {
    const tokens = this.tokenService.generateTokens({
      email: user.email,
      fullName: user.fullName,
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

  async verifyEmail(token: string) {
    const { email } = this.tokenService.verifyVerificationToken(token);
    const user = await this.usersService.findByEmail(email);

    if (!user) throw new UnauthorizedException('Invalid token');
    if (user.role !== ROLES.GUEST)
      throw new UnauthorizedException('Email already verified');

    await this.usersService.update(user.id, { role: ROLES.USER });

    return this.issueTokens({
      id: user.id,
      fullName: `${user.firstName} ${user.lastName}`,
      email: user.email,
      role: user.role,
      provider: user.provider,
      providerId: user.providerId,
    });
  }
}
