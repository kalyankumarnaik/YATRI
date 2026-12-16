import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
  UsePipes,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { UserRole } from '@yatri/types';
import { createVehicleSchema } from '@yatri/validation';
import { ZodValidationPipe } from '../../common/zod-validation.pipe';
import type { AuthenticatedUser } from '../auth/auth.types';
import { JwtAuthGuard } from '../auth/jwt.strategy';
import { Roles, RolesGuard } from '../auth/roles.guard';
import { VehiclesService } from './vehicles.service';

@ApiTags('Vehicles')
@Controller('vehicles')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class VehiclesController {
  constructor(private readonly vehicles: VehiclesService) {}

  @Post()
  @Roles(UserRole.DRIVER, UserRole.FLEET_MANAGER, UserRole.ADMIN)
  @ApiOperation({ summary: 'Register a new vehicle under captain or fleet inventory' })
  @UsePipes(new ZodValidationPipe(createVehicleSchema))
  createVehicle(
    @Req() req: Request & { user: AuthenticatedUser },
    @Body() body: Parameters<VehiclesService['createVehicle']>[1],
  ) {
    return this.vehicles.createVehicle(req.user.userId, body);
  }

  @Get()
  @Roles(UserRole.DRIVER, UserRole.FLEET_MANAGER, UserRole.ADMIN)
  @ApiOperation({ summary: 'List vehicles scoped by caller role' })
  listVehicles(@Req() req: Request & { user: AuthenticatedUser }) {
    return this.vehicles.listVehicles(req.user.userId, req.user.role);
  }

  @Patch(':id/active')
  @HttpCode(200)
  @Roles(UserRole.DRIVER, UserRole.FLEET_MANAGER, UserRole.ADMIN)
  @ApiOperation({ summary: 'Toggle vehicle active deployment availability' })
  toggleActive(@Param('id') id: string, @Body() body: { isActive: boolean }) {
    return this.vehicles.setActiveStatus(id, Boolean(body.isActive));
  }
}
