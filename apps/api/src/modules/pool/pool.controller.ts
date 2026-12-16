import { Body, Controller, Get, HttpCode, Param, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import type { AuthenticatedUser } from '../auth/auth.types';
import { JwtAuthGuard } from '../auth/jwt.strategy';
import { PoolService } from './pool.service';

@ApiTags('YATRI Pool')
@Controller('pool')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class PoolController {
  constructor(private readonly pool: PoolService) {}

  @Post()
  @ApiOperation({ summary: 'Open a new route-compatible YATRI Pool group' })
  createPool(
    @Req() req: Request & { user: AuthenticatedUser },
    @Body() body: Parameters<PoolService['createPool']>[1],
  ) {
    return this.pool.createPool(req.user.userId, body);
  }

  @Get('discover')
  @ApiOperation({ summary: 'Discover open pools with available capacity' })
  discover() {
    return this.pool.listOpenPools();
  }

  @Post(':id/join')
  @HttpCode(200)
  @ApiOperation({ summary: 'Evaluate detour/overlap & join compatible YATRI Pool with fare split' })
  joinPool(
    @Req() req: Request & { user: AuthenticatedUser },
    @Param('id') id: string,
    @Body() body: Parameters<PoolService['joinPool']>[2],
  ) {
    return this.pool.joinPool(id, req.user.userId, body);
  }

  @Post(':id/leave')
  @HttpCode(200)
  @ApiOperation({ summary: 'Cancel/leave pool seat and recalculate remaining fare shares' })
  leavePool(@Req() req: Request & { user: AuthenticatedUser }, @Param('id') id: string) {
    return this.pool.leavePool(id, req.user.userId);
  }
}
