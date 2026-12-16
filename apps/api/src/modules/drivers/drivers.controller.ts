import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
  UsePipes,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { UserRole } from '@yatri/types';
import {
  driverAvailabilitySchema,
  driverOnboardSchema,
  driverPayoutRequestSchema,
  reviewDriverKycSchema,
  uploadDriverDocumentSchema,
} from '@yatri/validation';
import { ZodValidationPipe } from '../../common/zod-validation.pipe';
import type { AuthenticatedUser } from '../auth/auth.types';
import { JwtAuthGuard } from '../auth/jwt.strategy';
import { Roles, RolesGuard } from '../auth/roles.guard';
import { DriversService } from './drivers.service';

@ApiTags('Drivers')
@Controller('drivers')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class DriversController {
  constructor(private readonly drivers: DriversService) {}

  @Post('onboard')
  @Roles(UserRole.DRIVER, UserRole.ADMIN)
  @ApiOperation({ summary: 'Onboard or update Captain KYC & masked settlement details' })
  @UsePipes(new ZodValidationPipe(driverOnboardSchema))
  onboard(
    @Req() req: Request & { user: AuthenticatedUser },
    @Body() body: Parameters<DriversService['onboard']>[1],
  ) {
    return this.drivers.onboard(req.user.userId, body);
  }

  @Get('me')
  @Roles(UserRole.DRIVER, UserRole.ADMIN)
  @ApiOperation({ summary: 'Get authenticated captain profile' })
  getMe(@Req() req: Request & { user: AuthenticatedUser }) {
    return this.drivers.getByUserIdOrThrow(req.user.userId);
  }

  @Post('documents')
  @Roles(UserRole.DRIVER, UserRole.ADMIN)
  @ApiOperation({ summary: 'Upload validated KYC document metadata with expiry tracking' })
  @UsePipes(new ZodValidationPipe(uploadDriverDocumentSchema))
  uploadDocument(
    @Req() req: Request & { user: AuthenticatedUser },
    @Body() body: Parameters<DriversService['uploadDocument']>[1],
  ) {
    return this.drivers.uploadDocument(req.user.userId, body);
  }

  @Get('documents')
  @Roles(UserRole.DRIVER, UserRole.ADMIN)
  @ApiOperation({ summary: 'List captain documents with upcoming expiry warnings' })
  listDocuments(@Req() req: Request & { user: AuthenticatedUser }) {
    return this.drivers.listDocumentsWithExpiryWarnings(req.user.userId);
  }

  @Patch('availability')
  @Roles(UserRole.DRIVER, UserRole.ADMIN)
  @ApiOperation({ summary: 'Toggle captain online/available status (requires VERIFIED KYC)' })
  @UsePipes(new ZodValidationPipe(driverAvailabilitySchema))
  setAvailability(
    @Req() req: Request & { user: AuthenticatedUser },
    @Body() body: Parameters<DriversService['setAvailability']>[1],
  ) {
    return this.drivers.setAvailability(req.user.userId, body);
  }

  @Post(':driverId/kyc-review')
  @HttpCode(200)
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Admin approve or reject captain KYC status' })
  @UsePipes(new ZodValidationPipe(reviewDriverKycSchema))
  reviewKyc(
    @Req() req: Request & { user: AuthenticatedUser },
    @Param('driverId') driverId: string,
    @Body() body: Parameters<DriversService['reviewKyc']>[2],
  ) {
    return this.drivers.reviewKyc(driverId, req.user.userId, body);
  }

  @Get('earnings')
  @Roles(UserRole.DRIVER, UserRole.ADMIN)
  @ApiOperation({ summary: 'Get daily/weekly/monthly captain earnings & commission breakdown' })
  getEarnings(@Req() req: Request & { user: AuthenticatedUser }) {
    return this.drivers.getEarningsSummary(req.user.userId);
  }

  @Post('payouts')
  @Roles(UserRole.DRIVER, UserRole.ADMIN)
  @ApiOperation({ summary: 'Request withdrawal payout to masked bank account / UPI' })
  @UsePipes(new ZodValidationPipe(driverPayoutRequestSchema))
  requestPayout(
    @Req() req: Request & { user: AuthenticatedUser },
    @Body() body: { amountPaise: number },
  ) {
    return this.drivers.requestPayout(req.user.userId, body.amountPaise);
  }

  @Get('ev-charging-hubs')
  @ApiOperation({ summary: 'Discover supported EV charging stations' })
  getEvHubs(@Query('city') city?: string) {
    return this.drivers.getEvChargingHubs(city);
  }

  @Get('training')
  @Roles(UserRole.DRIVER, UserRole.ADMIN)
  @ApiOperation({ summary: 'Get captain safety and EV training checklist' })
  getTraining(@Req() req: Request & { user: AuthenticatedUser }) {
    return this.drivers.getTrainingStatus(req.user.userId);
  }

  @Post('training/:moduleId/complete')
  @HttpCode(200)
  @Roles(UserRole.DRIVER, UserRole.ADMIN)
  @ApiOperation({ summary: 'Mark captain training module completed' })
  completeTraining(
    @Req() req: Request & { user: AuthenticatedUser },
    @Param('moduleId') moduleId: string,
  ) {
    return this.drivers.completeTrainingModule(req.user.userId, moduleId);
  }
}
