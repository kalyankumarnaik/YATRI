import { Body, Controller, Get, HttpCode, Param, Post, Put, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { UserRole, VehicleCategoryCode } from '@yatri/types';
import type { AuthenticatedUser } from '../auth/auth.types';
import { JwtAuthGuard } from '../auth/jwt.strategy';
import { Roles, RolesGuard } from '../auth/roles.guard';
import { AdminOpsService } from './admin-ops.service';

@ApiTags('Admin Operations & Config')
@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
@ApiBearerAuth()
export class AdminOpsController {
  constructor(private readonly ops: AdminOpsService) {}

  @Get('categories')
  @ApiOperation({ summary: 'List vehicle category pricing & surge cap settings' })
  listCategories() {
    return this.ops.listCategories();
  }

  @Put('categories/:code')
  @ApiOperation({ summary: 'Update category active state or demand multiplier cap' })
  updateCategory(
    @Req() req: Request & { user: AuthenticatedUser },
    @Param('code') code: VehicleCategoryCode,
    @Body() body: { isActive?: boolean; maxSurgeBps?: number },
  ) {
    return this.ops.updateCategory(req.user.userId, code, body);
  }

  @Get('zones')
  @ApiOperation({ summary: 'List serviceable city zones & surge ceiling governance' })
  listZones() {
    return this.ops.listZones();
  }

  @Put('zones/:cityCode')
  @ApiOperation({ summary: 'Enable/disable city zone or update demand surge cap' })
  updateZone(
    @Req() req: Request & { user: AuthenticatedUser },
    @Param('cityCode') cityCode: string,
    @Body() body: { isServiceable?: boolean; demandMultiplierCapBps?: number },
  ) {
    return this.ops.updateZone(req.user.userId, cityCode, body);
  }

  @Get('pricing-rules')
  @ApiOperation({ summary: 'List custom dynamic pricing overrides' })
  listPricingRules() {
    return this.ops.listPricingRules();
  }

  @Post('pricing-rules')
  @ApiOperation({ summary: 'Create dynamic pricing rule with audited surge ceiling' })
  createPricingRule(
    @Req() req: Request & { user: AuthenticatedUser },
    @Body() body: Parameters<AdminOpsService['createPricingRule']>[1],
  ) {
    return this.ops.createPricingRule(req.user.userId, body);
  }

  @Get('promos')
  @ApiOperation({ summary: 'List promotional discount codes' })
  listPromos() {
    return this.ops.listPromos();
  }

  @Post('promos')
  @ApiOperation({ summary: 'Create new promotional coupon campaign' })
  createPromo(
    @Req() req: Request & { user: AuthenticatedUser },
    @Body() body: Parameters<AdminOpsService['createPromo']>[1],
  ) {
    return this.ops.createPromo(req.user.userId, body);
  }

  @Post('campaigns/notify')
  @HttpCode(200)
  @ApiOperation({ summary: 'Broadcast deduplicated in-app notification campaign' })
  broadcastCampaign(
    @Req() req: Request & { user: AuthenticatedUser },
    @Body() body: { targetUserIds: string[]; title: string; body: string },
  ) {
    return this.ops.broadcastCampaign(req.user.userId, body);
  }

  @Post('refunds/:id/process')
  @HttpCode(200)
  @ApiOperation({ summary: 'Admin process pending refund with audit trail' })
  processRefund(@Req() req: Request & { user: AuthenticatedUser }, @Param('id') id: string) {
    return this.ops.processRefundBatch(req.user.userId, id);
  }

  @Get('system-health')
  @ApiOperation({ summary: 'Inspect API runtime memory, uptime, and database mode' })
  systemHealth() {
    return this.ops.getSystemHealth();
  }
}
