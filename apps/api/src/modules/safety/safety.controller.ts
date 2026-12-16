import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  Query,
  Req,
  UseGuards,
  UsePipes,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import {
  createTripShareSchema,
  nightGuardCheckInSchema,
  safetyIncidentSchema,
} from '@yatri/validation';
import { ZodValidationPipe } from '../../common/zod-validation.pipe';
import type { AuthenticatedUser } from '../auth/auth.types';
import { JwtAuthGuard } from '../auth/jwt.strategy';
import { SafetyService } from './safety.service';

@ApiTags('Safety (YATRI Shield & NightGuard)')
@Controller('safety')
export class SafetyController {
  constructor(private readonly safety: SafetyService) {}

  @Post('incidents')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Log SOS / deviation / NightGuard alert (clearly labeled simulated dispatch)',
  })
  @UsePipes(new ZodValidationPipe(safetyIncidentSchema))
  reportIncident(
    @Req() req: Request & { user: AuthenticatedUser },
    @Body() body: Parameters<SafetyService['reportIncident']>[2],
  ) {
    return this.safety.reportIncident(req.user.userId, req.user.role, body);
  }

  @Get('incidents')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List safety incidents scoped to caller or support/admin' })
  listIncidents(@Req() req: Request & { user: AuthenticatedUser }) {
    return this.safety.listIncidents(req.user.userId, req.user.role);
  }

  @Post('share')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create expiring privacy-preserving live trip share link' })
  @UsePipes(new ZodValidationPipe(createTripShareSchema))
  createTripShare(
    @Req() req: Request & { user: AuthenticatedUser },
    @Body() body: Parameters<SafetyService['createTripShare']>[2],
  ) {
    return this.safety.createTripShare(req.user.userId, req.user.role, body);
  }

  @Get('share/:token')
  @ApiOperation({ summary: 'Public redacted view of active non-expired trip share link' })
  getShareView(@Param('token') token: string, @Query('nowIso') nowIso?: string) {
    const now = nowIso ? new Date(nowIso) : new Date();
    return this.safety.getPublicShareView(token, now);
  }

  @Post('share/:token/revoke')
  @HttpCode(200)
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Immediately revoke an active trip sharing token' })
  revokeShare(@Req() req: Request & { user: AuthenticatedUser }, @Param('token') token: string) {
    return this.safety.revokeTripShare(token, req.user.userId);
  }

  @Post('check-in')
  @HttpCode(200)
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Submit NightGuard safety check-in (SAFE or NEED_SUPPORT)' })
  @UsePipes(new ZodValidationPipe(nightGuardCheckInSchema))
  nightGuardCheckIn(
    @Req() req: Request & { user: AuthenticatedUser },
    @Body() body: Parameters<SafetyService['recordNightGuardCheckIn']>[2],
  ) {
    return this.safety.recordNightGuardCheckIn(req.user.userId, req.user.role, body);
  }

  @Get('well-lit-hubs')
  @ApiOperation({ summary: 'Find nearest well-lit pickup hubs from YATRI geospatial directory' })
  wellLitHubs(@Query('lat') lat = '12.9756', @Query('lng') lng = '77.6066') {
    return this.safety.getWellLitHubs(Number(lat), Number(lng));
  }
}
