import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';

@Injectable()
export class EmailService {
  private transporter;

  constructor(private configService: ConfigService) {
    //TODO: ADD AWS SES
    this.transporter = nodemailer.createTransport({
      host: 'sandbox.smtp.mailtrap.io',
      port: 587,
      auth: {
        user: '08a0080869ec2a',
        pass: '1a9ffe1d443d93',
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
      from: '"Test App" <test@example.com>',
      to: email,
      subject: 'Please Confirm Your Email Address',
      // text: `Перейдіть за посиланням, щоб підтвердити вашу пошту: ${verificationLink}`,
      html: `<h1>Welcome!</h1>
        <p>Thank you for signing up with MoodMint. Please confirm your email address by clicking the link below:</p>
        <a href="${verificationLink}">Confirm Email</a>
        <p>If you did not sign up for this account, you can ignore this email.</p>
        <p>Thank you,</p>
        <p>MoodMint Team</p>`,
    });
  }
}
