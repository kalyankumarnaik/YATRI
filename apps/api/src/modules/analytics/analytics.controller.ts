import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { UserRole } from '@yatri/types';
import { JwtAuthGuard } from '../auth/jwt.strategy';
import { Roles, RolesGuard } from '../auth/roles.guard';
import { AnalyticsService } from './analytics.service';

@ApiTags('Analytics')
@Controller('analytics')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class AnalyticsController {
  constructor(private readonly analytics: AnalyticsService) {}

  @Get('overview')
  @Roles(UserRole.ADMIN, UserRole.FLEET_MANAGER, UserRole.SUPPORT_AGENT)
  @ApiOperation({ summary: 'Get platform operational KPIs, commission, and category breakdown' })
  getOverview() {
    return this.analytics.getOverview();
  }

  @Get('demand-heatmap')
  @ApiOperation({ summary: 'Get corridor demand heatmap intensity (synthetic model tagged)' })
  getHeatmap(@Query('hour') hour = '9', @Query('dayOfWeek') dayOfWeek = '2') {
    return this.analytics.getDemandHeatmap(Number(hour), Number(dayOfWeek));
  }
}
