import { EmailService } from '../notification/email.service';
import { Module } from '@nestjs/common';
import { Otp } from './entities/otp.entity';
import { OtpController } from './otp.controller';
import { OtpService } from './otp.service';
import { PasswordService } from '../auth/password.service';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { UsersModule } from '../users/users.module';

@Module({
  imports: [MikroOrmModule.forFeature([Otp]), UsersModule],
  controllers: [OtpController],
  providers: [OtpService, EmailService, PasswordService],
  exports: [OtpService],
})
export class OtpModule {}
