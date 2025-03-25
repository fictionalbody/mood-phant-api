import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { UsersModule } from '../users/users.module';
import { JwtModule } from '@nestjs/jwt';
import { JWT_CONFIG } from 'src/configs/jwt.config';
import { PasswordService } from './password.service';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TokenService } from './token.service';
import { NotificationModule } from '../notification/notification.module';
import { PassportModule } from '@nestjs/passport';
import { JwtStrategy } from './strategies/jwt.strategy';
import { LocalStrategy } from './strategies/local.strategy';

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
  controllers: [AuthController],
  providers: [
    AuthService,
    PasswordService,
    TokenService,
    JwtStrategy,
    LocalStrategy,
  ],
  exports: [JwtModule],
})
export class AuthModule {}
