import {
  Body,
  Controller,
  Get,
  Header,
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
  assignFleetMemberSchema,
  createFleetSchema,
  fuelExpenseSchema,
  maintenanceRecordSchema,
} from '@yatri/validation';
import { ZodValidationPipe } from '../../common/zod-validation.pipe';
import type { AuthenticatedUser } from '../auth/auth.types';
import { JwtAuthGuard } from '../auth/jwt.strategy';
import { Roles, RolesGuard } from '../auth/roles.guard';
import { FleetsService } from './fleets.service';

@ApiTags('Fleets')
@Controller('fleets')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class FleetsController {
  constructor(private readonly fleets: FleetsService) {}

  @Post()
  @Roles(UserRole.FLEET_MANAGER, UserRole.ADMIN)
  @ApiOperation({ summary: 'Register a fleet partner organization' })
  @UsePipes(new ZodValidationPipe(createFleetSchema))
  createFleet(
    @Req() req: Request & { user: AuthenticatedUser },
    @Body() body: Parameters<FleetsService['createFleet']>[1],
  ) {
    return this.fleets.createFleet(req.user.userId, body);
  }

  @Get()
  @Roles(UserRole.FLEET_MANAGER, UserRole.ADMIN, UserRole.DRIVER)
  @ApiOperation({ summary: 'List fleets accessible to caller organization' })
  listFleets(@Req() req: Request & { user: AuthenticatedUser }) {
    return this.fleets.listFleets(req.user.userId, req.user.role);
  }

  @Post(':id/members')
  @Roles(UserRole.FLEET_MANAGER, UserRole.ADMIN)
  @ApiOperation({ summary: 'Assign driver and optional fleet vehicle within org' })
  @UsePipes(new ZodValidationPipe(assignFleetMemberSchema))
  assignMember(
    @Req() req: Request & { user: AuthenticatedUser },
    @Param('id') id: string,
    @Body() body: Parameters<FleetsService['assignMember']>[3],
  ) {
    return this.fleets.assignMember(id, req.user.userId, req.user.role, body);
  }

  @Post(':id/maintenance')
  @Roles(UserRole.FLEET_MANAGER, UserRole.ADMIN)
  @ApiOperation({ summary: 'Schedule vehicle maintenance under org-scoped fleet' })
  @UsePipes(new ZodValidationPipe(maintenanceRecordSchema))
  scheduleMaintenance(
    @Req() req: Request & { user: AuthenticatedUser },
    @Param('id') id: string,
    @Body() body: Parameters<FleetsService['scheduleMaintenance']>[3],
  ) {
    return this.fleets.scheduleMaintenance(id, req.user.userId, req.user.role, body);
  }

  @Post(':id/expenses')
  @Roles(UserRole.FLEET_MANAGER, UserRole.ADMIN, UserRole.DRIVER)
  @ApiOperation({ summary: 'Record fuel or EV charging expense for fleet vehicle' })
  @UsePipes(new ZodValidationPipe(fuelExpenseSchema))
  recordExpense(
    @Req() req: Request & { user: AuthenticatedUser },
    @Param('id') id: string,
    @Body() body: Parameters<FleetsService['recordExpense']>[3],
  ) {
    return this.fleets.recordExpense(id, req.user.userId, req.user.role, body);
  }

  @Get(':id/analytics')
  @Roles(UserRole.FLEET_MANAGER, UserRole.ADMIN)
  @ApiOperation({ summary: 'Get fleet utilization, maintenance, and EV charging analytics' })
  getAnalytics(@Req() req: Request & { user: AuthenticatedUser }, @Param('id') id: string) {
    return this.fleets.getAnalytics(id, req.user.userId, req.user.role);
  }

  @Get(':id/export.csv')
  @Roles(UserRole.FLEET_MANAGER, UserRole.ADMIN)
  @Header('Content-Type', 'text/csv; charset=utf-8')
  @ApiOperation({ summary: 'Export formula-injection-safe fleet operations CSV report' })
  exportCsv(@Req() req: Request & { user: AuthenticatedUser }, @Param('id') id: string) {
    return this.fleets.exportOperationsCsv(id, req.user.userId, req.user.role);
  }
}
