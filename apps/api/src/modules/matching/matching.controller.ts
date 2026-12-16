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
import { UserRole } from '@yatri/types';
import {
  acceptOfferSchema,
  dispatchRideSchema,
  reassignRideSchema,
  rejectOfferSchema,
} from '@yatri/validation';
import { ZodValidationPipe } from '../../common/zod-validation.pipe';
import type { AuthenticatedUser } from '../auth/auth.types';
import { JwtAuthGuard } from '../auth/jwt.strategy';
import { Roles, RolesGuard } from '../auth/roles.guard';
import { MatchingService } from './matching.service';

@ApiTags('Matching')
@Controller('matching')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class MatchingController {
  constructor(private readonly matching: MatchingService) {}

  @Post('dispatch')
  @HttpCode(200)
  @ApiOperation({
    summary: 'Rank nearby drivers with SmartMatch explainability and dispatch ride offer',
  })
  @UsePipes(new ZodValidationPipe(dispatchRideSchema))
  dispatchRide(@Body() body: Parameters<MatchingService['dispatchRide']>[0]) {
    return this.matching.dispatchRide(body);
  }

  @Post('accept')
  @HttpCode(200)
  @Roles(UserRole.DRIVER, UserRole.ADMIN)
  @ApiOperation({
    summary: 'Atomically lock driver and assign them to the ride (prevents double-booking)',
  })
  @UsePipes(new ZodValidationPipe(acceptOfferSchema))
  acceptOffer(
    @Req() req: Request & { user: AuthenticatedUser },
    @Body() body: { rideId: string; driverId?: string; vehicleId?: string },
  ) {
    const targetDriverId =
      req.user.role === UserRole.ADMIN && body.driverId ? body.driverId : req.user.userId;
    return this.matching.acceptOffer({
      rideId: body.rideId,
      driverId: targetDriverId,
      vehicleId: body.vehicleId,
    });
  }

  @Post('reject')
  @HttpCode(200)
  @Roles(UserRole.DRIVER, UserRole.ADMIN)
  @ApiOperation({
    summary: 'Reject ride offer, exclude driver, and automatically dispatch next ranked captain',
  })
  @UsePipes(new ZodValidationPipe(rejectOfferSchema))
  rejectOffer(
    @Req() req: Request & { user: AuthenticatedUser },
    @Body() body: { rideId: string; driverId?: string; reason?: string },
  ) {
    const targetDriverId =
      req.user.role === UserRole.ADMIN && body.driverId ? body.driverId : req.user.userId;
    return this.matching.rejectOffer({
      rideId: body.rideId,
      driverId: targetDriverId,
      reason: body.reason,
    });
  }

  @Post('reassign')
  @HttpCode(200)
  @ApiOperation({
    summary: 'Handle driver timeout and trigger automatic SmartMatch reassignment',
  })
  @UsePipes(new ZodValidationPipe(reassignRideSchema))
  reassignRide(@Body() body: Parameters<MatchingService['handleTimeoutAndReassign']>[0]) {
    return this.matching.handleTimeoutAndReassign(body);
  }

  @Get('rides/:rideId')
  @ApiOperation({
    summary: 'Inspect SmartMatch candidate rankings, offer history, and exclusion state',
  })
  getMatchingSnapshot(@Param('rideId') rideId: string) {
    return this.matching.getMatchingSnapshot(rideId);
  }
}
