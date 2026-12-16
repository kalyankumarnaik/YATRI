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
import { UserRole } from '@yatri/types';
import { driverTelemetrySchema } from '@yatri/validation';
import { ZodValidationPipe } from '../../common/zod-validation.pipe';
import type { AuthenticatedUser } from '../auth/auth.types';
import { JwtAuthGuard } from '../auth/jwt.strategy';
import { Roles, RolesGuard } from '../auth/roles.guard';
import { RealtimeGateway } from './realtime.gateway';
import { RealtimeService } from './realtime.service';

@ApiTags('Realtime')
@Controller('realtime')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class RealtimeController {
  constructor(
    private readonly realtime: RealtimeService,
    private readonly gateway: RealtimeGateway,
  ) {}

  @Post('telemetry')
  @HttpCode(200)
  @Roles(UserRole.DRIVER, UserRole.ADMIN)
  @ApiOperation({
    summary: 'Submit captain GPS update with rate throttling and simulated-GPS tagging',
  })
  @UsePipes(new ZodValidationPipe(driverTelemetrySchema))
  submitTelemetry(
    @Req() req: Request & { user: AuthenticatedUser },
    @Body()
    body: {
      rideId?: string;
      lat: number;
      lng: number;
      headingDeg?: number;
      speedKmh?: number;
      accuracyMeters?: number;
      isSimulated?: boolean;
    },
  ) {
    const result = this.realtime.ingestLocationUpdate({
      driverId: req.user.userId,
      ...body,
    });
    if (result.accepted && body.rideId) {
      this.gateway.broadcastTelemetry(body.rideId, result.telemetry);
    }
    return result;
  }

  @Post('rides/:rideId/simulate-step')
  @HttpCode(200)
  @ApiOperation({
    summary: 'Advance simulated GPS location step along ride route (isSimulated: true)',
  })
  simulateStep(@Req() req: Request & { user: AuthenticatedUser }, @Param('rideId') rideId: string) {
    // Allow rapid sequential demo steps cleanly when simulated step endpoint is called
    const step = this.realtime.advanceSimulatedTrack(
      rideId,
      req.user.userId,
      req.user.role,
      Date.now() + 2000,
    );
    if (step.accepted) {
      this.gateway.broadcastTelemetry(rideId, step.telemetry);
    }
    return step;
  }

  @Get('rides/:rideId/sync')
  @ApiOperation({
    summary: 'Reconnection recovery snapshot: ride status, latest GPS + staleness, ETA, messages',
  })
  syncRideState(
    @Req() req: Request & { user: AuthenticatedUser },
    @Param('rideId') rideId: string,
    @Query('nowMs') nowMs?: string,
  ) {
    const parsedNow = nowMs && !Number.isNaN(Number(nowMs)) ? Number(nowMs) : Date.now();
    return this.realtime.buildSyncSnapshot(rideId, req.user.userId, req.user.role, parsedNow);
  }
}
