import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  Req,
  UseGuards,
  UsePipes,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { RideStatus, UserRole } from '@yatri/types';
import { cancelRideSchema, createRideSchema, verifyRideOtpSchema } from '@yatri/validation';
import { ZodValidationPipe } from '../../common/zod-validation.pipe';
import type { AuthenticatedUser } from '../auth/auth.types';
import { JwtAuthGuard } from '../auth/jwt.strategy';
import { RidesService } from './rides.service';

@ApiTags('Rides')
@Controller('rides')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class RidesController {
  constructor(private readonly rides: RidesService) {}

  @Post()
  @ApiOperation({
    summary: 'Create a new ride booking (supports FareLock, multi-stop, scheduled, round-trip)',
  })
  @UsePipes(new ZodValidationPipe(createRideSchema))
  createRide(
    @Req() req: Request & { user: AuthenticatedUser },
    @Body() body: Parameters<RidesService['createRide']>[1],
  ) {
    return this.rides.createRide(req.user.userId, body);
  }

  @Get()
  @ApiOperation({ summary: 'List rides scoped to caller role' })
  listRides(@Req() req: Request & { user: AuthenticatedUser }) {
    return this.rides.listRidesForUser(req.user.userId, req.user.role);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get ride details and state history' })
  getRide(@Req() req: Request & { user: AuthenticatedUser }, @Param('id') id: string) {
    return this.rides.getRideOrThrow(id, req.user.userId, req.user.role);
  }

  @Post(':id/cancel')
  @HttpCode(200)
  @ApiOperation({ summary: 'Cancel ride with transparent fee calculation' })
  @UsePipes(new ZodValidationPipe(cancelRideSchema))
  cancelRide(
    @Req() req: Request & { user: AuthenticatedUser },
    @Param('id') id: string,
    @Body() body: { reason: string },
  ) {
    return this.rides.cancelRide(id, req.user.userId, req.user.role, body.reason);
  }

  @Post(':id/arriving')
  @HttpCode(200)
  @ApiOperation({ summary: 'Captain marks ride as DRIVER_ARRIVING' })
  markArriving(@Req() req: Request & { user: AuthenticatedUser }, @Param('id') id: string) {
    return this.rides.transitionStatus(id, RideStatus.DRIVER_ARRIVING, req.user.userId);
  }

  @Post(':id/arrived')
  @HttpCode(200)
  @ApiOperation({ summary: 'Captain marks arrival at pickup point' })
  markArrived(@Req() req: Request & { user: AuthenticatedUser }, @Param('id') id: string) {
    return this.rides.transitionStatus(id, RideStatus.DRIVER_ARRIVED, req.user.userId);
  }

  @Post(':id/verify-otp')
  @HttpCode(200)
  @ApiOperation({ summary: 'Verify 4-digit ride OTP and transition to IN_PROGRESS' })
  @UsePipes(new ZodValidationPipe(verifyRideOtpSchema))
  verifyOtp(
    @Req() req: Request & { user: AuthenticatedUser },
    @Param('id') id: string,
    @Body() body: { otp: string },
  ) {
    return this.rides.verifyOtpAndStartRide(id, req.user.userId, body.otp);
  }

  @Post(':id/complete')
  @HttpCode(200)
  @ApiOperation({ summary: 'Complete active trip and finalize fare' })
  completeRide(@Req() req: Request & { user: AuthenticatedUser }, @Param('id') id: string) {
    return this.rides.transitionStatus(id, RideStatus.COMPLETED, req.user.userId, 'Trip completed');
  }

  @Post(':id/repeat')
  @ApiOperation({ summary: 'Repeat a previous ride booking' })
  repeatRide(@Req() req: Request & { user: AuthenticatedUser }, @Param('id') id: string) {
    return this.rides.repeatRide(id, req.user.userId);
  }

  @Get(':id/invoice')
  @ApiOperation({ summary: 'Generate itemized digital invoice summary for ride' })
  getInvoice(@Req() req: Request & { user: AuthenticatedUser }, @Param('id') id: string) {
    const ride = this.rides.getRideOrThrow(id, req.user.userId, req.user.role as UserRole);
    return {
      invoiceNumber: `INV-${ride.id.slice(-8).toUpperCase()}`,
      rideId: ride.id,
      category: ride.category,
      distanceKm: ride.estimatedDistanceKm,
      durationMin: ride.estimatedDurationMin,
      totalPaise: ride.finalFarePaise ?? ride.lockedFarePaise,
      cancellationFeePaise: ride.cancellationFeePaise,
      paymentMethod: ride.paymentMethod,
      issuedAtIso: ride.completedAtIso ?? ride.createdAtIso,
    };
  }
}
