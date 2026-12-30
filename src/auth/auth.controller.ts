import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
  ValidationPipe,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import { LocalAuthGuard } from './guard/local.guard';
import { SendOtpDto } from './dto/send-otp.dto';
import { VerifyOtpDto } from './dto/verify-otp.dto';
import { RefreshOtpDto } from './dto/refresh-otp.dto';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Get()
  async getHello() {
    return 'Hello World!';
  }

  @Post('login')
  async login(@Body() body: any) {
    return this.authService.login(body.username, body.password);
  }

  @Post('login-with-role')
  async loginWithRole(@Body() body: any) {
    return this.authService.loginWithRole(body.username, body.password);
  }

  @Post('refresh')
  async refresh(@Body() body: any) {
    return this.authService.refresh(body.refreshToken);
  }

  
// ── OTP login (segundo portal) ────────────────────────────────────────────
  @Post('otp/request')
  async requestOtp(
    @Body(new ValidationPipe({ whitelist: true })) body: SendOtpDto,
  ) {
    await this.authService.requestOtp(body.email);
    return { message: 'Código enviado al correo' };
  }

  @Post('otp/login')
  async loginWithOtp(
    @Body(new ValidationPipe({ whitelist: true })) body: VerifyOtpDto,
  ) {
    return this.authService.loginWithOtp(body.email, body.code);
  }

  @Post('otp/refresh')
  @HttpCode(200)
  async refreshOtp(
    // 401 y no 400: el frontend solo cierra la sesión con 401/403 al refrescar
    @Body(
      new ValidationPipe({
        whitelist: true,
        errorHttpStatusCode: HttpStatus.UNAUTHORIZED,
      }),
    )
    body: RefreshOtpDto,
  ) {
    return this.authService.refreshOtp(body.refreshToken);
  }
}
