import * as nodemailer from 'nodemailer';

import { ConfigService } from '@nestjs/config';
import { Injectable } from '@nestjs/common';

@Injectable()
export class EmailService {
  private transporter;

  constructor(private configService: ConfigService) {
    this.transporter = nodemailer.createTransport({
      host: this.configService.get('SMTP_HOST'),
      port: this.configService.get('SMTP_PORT'),
      secure: this.configService.get('SMTP_SECURE'),
      auth: {
        user: this.configService.get('SMTP_USER'),
        pass: this.configService.get('SMTP_PASS'),
      },
    });
  }

  async sendVerificationEmail(
    email: string,
    token: string,
    confirmUrl: string,
  ) {
    const verificationLink = `${confirmUrl}?token=${token}`;

    await this.transporter.sendMail({
      from: this.configService.get('EMAIL_FROM'),
      to: email,
      subject: 'Please Confirm Your Email Address',
      html: `<h1>Welcome!</h1>
        <p>Thank you for signing up with MoodPhant. Please confirm your email address by clicking the link below:</p>
        <a href="${verificationLink}">Confirm Email</a>
        <p>If you did not sign up for this account, you can ignore this email.</p>
        <p>Thank you,</p>
        <p>MoodPhant Team</p>`,
    });
  }

  async sendSubscriptionActivatedEmail(email: string) {
    await this.transporter.sendMail({
      from: this.configService.get('EMAIL_FROM'),
      to: email,
      subject: 'Your MoodPhant subscription is active',
      html: `<h1>Welcome to MoodPhant!</h1>
        <p>Your subscription is now active. You can sign in at any time using your email address and the password recovery flow.</p>
        <p>Thank you for joining MoodPhant.</p>
        <p>MoodPhant Team</p>`,
    });
  }

  async sendOtpEmail(email: string, otp: string) {
    await this.transporter.sendMail({
      from: this.configService.get('EMAIL_FROM'),
      to: email,
      subject: 'Your Password Reset Code',
      html: `<p>Your OTP code is <strong>${otp}</strong>. It is valid for 15 minutes.</p>
        <p>If you did not request this code, please ignore this email.</p>`,
    });
  }
}
