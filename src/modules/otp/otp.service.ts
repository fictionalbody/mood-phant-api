import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Otp } from './entities/otp.entity';
import { DateHelper } from 'src/common/utils';
import { Op } from 'sequelize';
import * as bcrypt from 'bcryptjs';
import { PasswordService } from '../auth/password.service';
import { EmailService } from '../notification/email.service';
import { UsersService } from '../users/users.service';

const MAX_ATTEMPTS = 3;

@Injectable()
export class OtpService {
  constructor(
    @InjectModel(Otp)
    private otpModel: typeof Otp,
    private readonly mailService: EmailService,
    private readonly passwordService: PasswordService,
    private readonly usersService: UsersService,
  ) {}
  async findValidOtpByEmail(email: string) {
    return this.otpModel.findOne({
      where: {
        email,
        expiresAt: { [Op.gt]: new Date() },
      },
      order: [['createdAt', 'DESC']],
    });
  }
  async requestOtp(email: string) {
    const user = await this.usersService.findByEmail(email);
    if (!user) return;

    const otp = await this.generateOtp(email);
    await this.mailService.sendOtpEmail(email, otp);
  }

  async generateOtp(email: string) {
    const oneMinuteAgo = DateHelper.dayjs().subtract(1, 'minute').toDate();

    const recentOtp = await this.otpModel.findOne({
      where: {
        email,
        createdAt: { [Op.gt]: oneMinuteAgo },
      },
      order: [['createdAt', 'DESC']],
    });

    if (recentOtp) {
      throw new BadRequestException(
        'OTP already requested. Try again in 1 minute.',
      );
    }

    await this.otpModel.destroy({ where: { email } });

    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const hashedCode = await bcrypt.hash(code, 10);

    await this.otpModel.create({
      email,
      code: hashedCode,
      expiresAt: DateHelper.dayjs().add(15, 'minute').toDate(),
    });

    return code;
  }

  async validateOtpResetPassword(
    email: string,
    code: string,
    password: string,
  ) {
    const optEntity = await this.findValidOtpByEmail(email);
    if (!optEntity) {
      throw new BadRequestException('Invalid or expired OTP');
    }
    if (optEntity.get('attempts') >= MAX_ATTEMPTS) {
      // await this.otpModel.destroy({ where: { id: optEntity.get('id') } });
      throw new BadRequestException(
        'Too many invalid attempts. Request a new OTP.',
      );
    }

    const isMatch = await bcrypt.compare(code, optEntity.get('code'));
    if (!isMatch) {
      optEntity.set('attempts', optEntity.get('attempts') + 1);
      await optEntity.save();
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
    await this.otpModel.destroy({ where: { email } });
  }
}
