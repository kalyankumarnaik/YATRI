import { Body, Controller, Get, HttpCode, Post, Req, UseGuards, UsePipes } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { UserRole } from '@yatri/types';
import {
  forgotPasswordSchema,
  loginSchema,
  otpVerifySchema,
  refreshTokenSchema,
  registerSchema,
  resetPasswordSchema,
} from '@yatri/validation';
import { ZodValidationPipe } from '../../common/zod-validation.pipe';
import { AuthService } from './auth.service';
import type { AuthenticatedUser } from './auth.types';
import { JwtAuthGuard } from './jwt.strategy';
import { Roles, RolesGuard } from './roles.guard';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  @ApiOperation({ summary: 'Register a new YATRI account (Passenger, Driver, or Fleet Manager)' })
  @UsePipes(new ZodValidationPipe(registerSchema))
  async register(@Body() body: Parameters<AuthService['register']>[0], @Req() req: Request) {
    return this.authService.register(body, {
      userAgent: req.headers['user-agent'],
      ipAddress: req.ip,
    });
  }

  @Post('login')
  @HttpCode(200)
  @ApiOperation({ summary: 'Login with email or phone and password' })
  @UsePipes(new ZodValidationPipe(loginSchema))
  async login(@Body() body: Parameters<AuthService['login']>[0], @Req() req: Request) {
    return this.authService.login(body, {
      userAgent: req.headers['user-agent'],
      ipAddress: req.ip,
    });
  }

  @Post('refresh')
  @HttpCode(200)
  @ApiOperation({ summary: 'Rotate refresh token and issue new access token' })
  @UsePipes(new ZodValidationPipe(refreshTokenSchema))
  async refresh(@Body() body: { refreshToken: string }) {
    return this.authService.refresh(body.refreshToken);
  }

  @Post('otp/request')
  @HttpCode(200)
  @ApiOperation({ summary: 'Request email or phone OTP verification code' })
  async requestOtp(@Body() body: { target: string; channel: 'EMAIL' | 'PHONE' }) {
    return this.authService.requestOtp(body.target, body.channel);
  }

  @Post('otp/verify')
  @HttpCode(200)
  @ApiOperation({ summary: 'Verify email or phone OTP code' })
  @UsePipes(new ZodValidationPipe(otpVerifySchema))
  async verifyOtp(@Body() body: { target: string; channel: 'EMAIL' | 'PHONE'; otp: string }) {
    return this.authService.verifyOtp(body.target, body.channel, body.otp);
  }

  @Post('forgot-password')
  @HttpCode(200)
  @ApiOperation({ summary: 'Request password reset token' })
  @UsePipes(new ZodValidationPipe(forgotPasswordSchema))
  async forgotPassword(@Body() body: { email: string }) {
    return this.authService.forgotPassword(body.email);
  }

  @Post('reset-password')
  @HttpCode(200)
  @ApiOperation({ summary: 'Reset password using reset token and revoke all sessions' })
  @UsePipes(new ZodValidationPipe(resetPasswordSchema))
  async resetPassword(@Body() body: { token: string; newPassword: string }) {
    return this.authService.resetPassword(body.token, body.newPassword);
  }

  @Post('google')
  @HttpCode(200)
  @ApiOperation({ summary: 'Optional Google OAuth token exchange' })
  async googleLogin(@Body() body: { idToken: string }) {
    return this.authService.googleOAuthExchange(body.idToken);
  }

  @Post('logout')
  @HttpCode(200)
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Revoke current session' })
  async logout(@Req() req: Request & { user: AuthenticatedUser }) {
    return this.authService.logout(req.user.sessionId);
  }

  @Post('logout-all')
  @HttpCode(200)
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Revoke all active sessions for the current user' })
  async logoutAll(@Req() req: Request & { user: AuthenticatedUser }) {
    return this.authService.logoutAll(req.user.userId);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get authenticated user profile summary' })
  async me(@Req() req: Request & { user: AuthenticatedUser }) {
    return this.authService.getProfile(req.user.userId);
  }

  @Get('admin-probe')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Verify ADMIN RBAC authorization guard' })
  adminProbe(@Req() req: Request & { user: AuthenticatedUser }) {
    return { authorized: true, role: req.user.role };
  }
}
