import { Controller, Post, Body } from '@nestjs/common';
import { OtpService } from './otp.service';
import { CreateOtpDto } from './dto/create-otp.dto';
import { VerifyOtpDto } from './dto/verify-otp.dto';
import { ApiOperation } from '@nestjs/swagger';
import { Public } from 'src/common/decorators';

@Controller('auth/otp')
export class OtpController {
  constructor(private readonly otpService: OtpService) {}

  @Public()
  // @ApiOkResponse({ type: RefreshResponseDto })
  @ApiOperation({ operationId: 'createOtp' })
  @Post()
  async createOtp(@Body() dto: CreateOtpDto) {
    await this.otpService.requestOtp(dto.email);
    return { message: 'OTP has been sent if email exists' };
  }

  @Public()
  // @ApiOkResponse({ type: RefreshResponseDto })
  @ApiOperation({ operationId: 'resetPassword' })
  @Post('reset-password')
  async resetPasswordVerifyDto(@Body() dto: VerifyOtpDto) {
    await this.otpService.validateOtpResetPassword(
      dto.email,
      dto.code,
      dto.newPassword,
    );
    return { message: 'Password has been successfully reset' };
  }
}
