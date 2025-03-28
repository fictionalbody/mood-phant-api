import { EmailService } from '../notification/email.service';
import { Module } from '@nestjs/common';
import { Otp } from './entities/otp.entity';
import { OtpController } from './otp.controller';
import { OtpService } from './otp.service';
import { PasswordService } from '../auth/password.service';
import { SequelizeModule } from '@nestjs/sequelize';
import { UsersModule } from '../users/users.module';
import { UsersService } from '../users/users.service';

@Module({
  imports: [SequelizeModule.forFeature([Otp]), UsersModule],
  controllers: [OtpController],
  providers: [OtpService, EmailService, PasswordService],
  exports: [OtpService],
})
export class OtpModule {}
