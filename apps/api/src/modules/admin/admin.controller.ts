import {
  Body,
  Controller,
  Get,
  Header,
  HttpCode,
  Param,
  Patch,
  Post,
  Put,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { UserRole, VerificationStatus } from '@yatri/types';
import type { AuthenticatedUser } from '../auth/auth.types';
import { JwtAuthGuard } from '../auth/jwt.strategy';
import { Roles, RolesGuard } from '../auth/roles.guard';
import { AdminService, type FraudCaseRecord } from './admin.service';

@ApiTags('Admin Governance')
@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
@ApiBearerAuth()
export class AdminController {
  constructor(private readonly admin: AdminService) {}

  @Get('users')
  @ApiOperation({ summary: 'List all platform user accounts without sensitive hashes' })
  listUsers() {
    return this.admin.listUsers();
  }

  @Patch('users/:id/status')
  @HttpCode(200)
  @ApiOperation({ summary: 'Suspend or reactivate a platform user with immutable audit logging' })
  updateUserStatus(
    @Req() req: Request & { user: AuthenticatedUser },
    @Param('id') id: string,
    @Body() body: { isActive: boolean },
  ) {
    return this.admin.updateUserStatus(req.user.userId, id, Boolean(body.isActive));
  }

  @Get('drivers/pending')
  @ApiOperation({ summary: 'List pending or rejected Captain KYC verification profiles' })
  listPendingDrivers() {
    return this.admin.listPendingKycDrivers();
  }

  @Post('drivers/:driverId/review')
  @HttpCode(200)
  @ApiOperation({ summary: 'Approve or reject Captain KYC status with audit log entry' })
  reviewDriver(
    @Req() req: Request & { user: AuthenticatedUser },
    @Param('driverId') driverId: string,
    @Body() body: { status: VerificationStatus; note?: string },
  ) {
    return this.admin.reviewDriverKyc(req.user.userId, driverId, body.status, body.note);
  }

  @Get('fraud-cases')
  @ApiOperation({ summary: 'List fraud & promo/referral abuse investigations' })
  listFraudCases() {
    return this.admin.listFraudCases();
  }

  @Post('fraud-cases')
  @ApiOperation({ summary: 'Open fraud investigation record' })
  openFraudCase(
    @Req() req: Request & { user: AuthenticatedUser },
    @Body() body: { targetUserId: string; reason: string; severity?: FraudCaseRecord['severity'] },
  ) {
    return this.admin.openFraudCase(req.user.userId, {
      targetUserId: body.targetUserId,
      reason: body.reason,
      severity: body.severity ?? 'HIGH',
    });
  }

  @Get('feature-flags')
  @ApiOperation({ summary: 'List dynamic platform feature flags' })
  listFlags() {
    return this.admin.listFeatureFlags();
  }

  @Put('feature-flags/:key')
  @ApiOperation({ summary: 'Toggle or update feature flag rollout percentage' })
  upsertFlag(
    @Req() req: Request & { user: AuthenticatedUser },
    @Param('key') key: string,
    @Body() body: { enabled: boolean; rolloutPct?: number; description?: string },
  ) {
    return this.admin.upsertFeatureFlag(req.user.userId, key, body);
  }

  @Get('config')
  @ApiOperation({ summary: 'Read system configuration parameters' })
  getSystemConfig() {
    return this.admin.listSystemConfig();
  }

  @Put('config/:key')
  @ApiOperation({ summary: 'Update system configuration parameter with audit logging' })
  upsertConfig(
    @Req() req: Request & { user: AuthenticatedUser },
    @Param('key') key: string,
    @Body() body: { value: string; category?: string },
  ) {
    return this.admin.upsertSystemConfig(req.user.userId, key, body.value, body.category);
  }

  @Get('audit-logs')
  @ApiOperation({ summary: 'Query immutable administrative audit log entries' })
  listAuditLogs(@Query('action') action?: string) {
    return this.admin.listAuditLogs(action);
  }

  @Get('audit-logs/export.csv')
  @Header('Content-Type', 'text/csv; charset=utf-8')
  @ApiOperation({ summary: 'Export formula-safe audit logs CSV' })
  exportAuditCsv(@Query('action') action?: string) {
    return this.admin.exportAuditCsv(action);
  }
}
