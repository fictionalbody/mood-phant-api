import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { EntityManager } from '@mikro-orm/postgresql';
import { InjectRepository } from '@mikro-orm/nestjs';
import { EntityRepository } from '@mikro-orm/core';

import { Otp } from './entities/otp.entity';
import { DateHelper } from 'src/common/utils';
import * as bcrypt from 'bcryptjs';
import { PasswordService } from '../auth/password.service';
import { EmailService } from '../notification/email.service';
import { UsersService } from '../users/users.service';

const MAX_ATTEMPTS = 3;

@Injectable()
export class OtpService {
  constructor(
    @InjectRepository(Otp)
    private readonly otpRepo: EntityRepository<Otp>,
    private readonly em: EntityManager,
    private readonly mailService: EmailService,
    private readonly passwordService: PasswordService,
    private readonly usersService: UsersService,
  ) {}

  async findValidOtpByEmail(email: string) {
    return this.otpRepo.findOne(
      { email, expiresAt: { $gt: new Date() } },
      { orderBy: { createdAt: 'DESC' } },
    );
  }

  async requestOtp(email: string) {
    const user = await this.usersService.findByEmail(email);
    if (!user) return;

    const otp = await this.generateOtp(email);
    await this.mailService.sendOtpEmail(email, otp);
  }

  async generateOtp(email: string) {
    const oneMinuteAgo = DateHelper.dayjs().subtract(1, 'minute').toDate();

    const recentOtp = await this.otpRepo.findOne(
      { email, createdAt: { $gt: oneMinuteAgo } },
      { orderBy: { createdAt: 'DESC' } },
    );

    if (recentOtp) {
      throw new BadRequestException(
        'OTP already requested. Try again in 1 minute.',
      );
    }

    await this.em.nativeDelete(Otp, { email });

    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const hashedCode = await bcrypt.hash(code, 10);

    const otp = this.otpRepo.create({
      email,
      code: hashedCode,
      expiresAt: DateHelper.dayjs().add(15, 'minute').toDate(),
    });
    await this.em.flush();

    return code;
  }

  async validateOtpResetPassword(
    email: string,
    code: string,
    password: string,
  ) {
    const otpEntity = await this.findValidOtpByEmail(email);
    if (!otpEntity) {
      throw new BadRequestException('Invalid or expired OTP');
    }
    if (otpEntity.attempts >= MAX_ATTEMPTS) {
      throw new BadRequestException(
        'Too many invalid attempts. Request a new OTP.',
      );
    }

    const isMatch = await bcrypt.compare(code, otpEntity.code);
    if (!isMatch) {
      otpEntity.attempts += 1;
      await this.em.flush();
      throw new BadRequestException('Invalid or expired OTP');
    }

    const user = await this.usersService.findByEmail(email);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const hashed = await this.passwordService.hashPassword(password);
    await this.usersService.updatePassword(user.id, hashed);

    await this.invalidateAllOtps(email);
  }

  async invalidateAllOtps(email: string) {
    await this.em.nativeDelete(Otp, { email });
  }
}
