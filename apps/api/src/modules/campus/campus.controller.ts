import { Body, Controller, Get, Post, Query, Req, UseGuards, UsePipes } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { campusVerificationSchema } from '@yatri/validation';
import { ZodValidationPipe } from '../../common/zod-validation.pipe';
import type { AuthenticatedUser } from '../auth/auth.types';
import { JwtAuthGuard } from '../auth/jwt.strategy';
import { CampusService } from './campus.service';

@ApiTags('YATRI Campus')
@Controller('campus')
export class CampusController {
  constructor(private readonly campus: CampusService) {}

  @Get('list')
  @ApiOperation({ summary: 'List supported colleges, pickup gates, and semester passes' })
  listCampuses(@Query('city') city?: string) {
    return this.campus.listCampuses(city);
  }

  @Post('verify')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Verify college identity against institutional domain allowlist' })
  @UsePipes(new ZodValidationPipe(campusVerificationSchema))
  verifyStudent(
    @Req() req: Request & { user: AuthenticatedUser },
    @Body() body: Parameters<CampusService['verifyStudent']>[1],
  ) {
    return this.campus.verifyStudent(req.user.userId, body);
  }

  @Get('dashboard')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get student campus verification, discounts, and event shuttles' })
  getDashboard(@Req() req: Request & { user: AuthenticatedUser }) {
    return this.campus.getDashboard(req.user.userId);
  }

  @Post('event-shuttles')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Schedule group campus event transport shuttle' })
  bookEventShuttle(
    @Req() req: Request & { user: AuthenticatedUser },
    @Body() body: Parameters<CampusService['bookEventShuttle']>[1],
  ) {
    return this.campus.bookEventShuttle(req.user.userId, body);
  }
}
