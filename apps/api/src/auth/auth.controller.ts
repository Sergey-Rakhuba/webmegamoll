import { Body, Controller, HttpCode, Post, Req } from '@nestjs/common';
import type { Request } from 'express';
import { AuthService } from './auth.service';
import { RequestOtpDto, VerifyOtpDto } from './dto';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  /** Крок 1: надіслати SMS-код на телефон */
  @Post('otp/request')
  @HttpCode(200)
  request(@Body() dto: RequestOtpDto) {
    return this.auth.requestOtp(dto.phone);
  }

  /** Крок 2: перевірити код (і за потреби прийняти згоди) → JWT */
  @Post('otp/verify')
  @HttpCode(200)
  verify(@Body() dto: VerifyOtpDto, @Req() req: Request) {
    return this.auth.verifyOtp(dto, {
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }
}
