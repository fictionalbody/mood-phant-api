import { ConfigModule, ConfigService } from '@nestjs/config';
import { GoogleStrategy, JwtStrategy, LocalStrategy } from './strategies';

import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JWT_CONFIG } from 'src/configs/jwt.config';
import { JwtModule } from '@nestjs/jwt';
import { Module } from '@nestjs/common';
import { NotificationModule } from '../notification/notification.module';
import { OAuthController } from './oauth.controller';
import { OAuthService } from './oauth.service';
import { PassportModule } from '@nestjs/passport';
import { PasswordService } from './password.service';
import { TokenService } from './token.service';
import { UsersModule } from '../users/users.module';

@Module({
  imports: [
    PassportModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        secret: configService.get('JWT_ACCESS_SECRET'),
        signOptions: {
          expiresIn: JWT_CONFIG.expiresIn,
        },
      }),
      inject: [ConfigService],
    }),
    UsersModule,
    NotificationModule,
  ],
  controllers: [AuthController, OAuthController],
  providers: [
    AuthService,
    PasswordService,
    TokenService,
    JwtStrategy,
    LocalStrategy,
    GoogleStrategy,
    OAuthService,
  ],
  exports: [AuthService, JwtModule],
})
export class AuthModule {}
