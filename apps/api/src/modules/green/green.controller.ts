import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import type { AuthenticatedUser } from '../auth/auth.types';
import { JwtAuthGuard } from '../auth/jwt.strategy';
import { GreenService } from './green.service';

@ApiTags('YATRI Green Sustainability')
@Controller('green')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class GreenController {
  constructor(private readonly green: GreenService) {}

  @Get('summary')
  @ApiOperation({
    summary: 'Get modeled carbon savings, EV impact badges, and baseline disclosure',
  })
  getSummary(@Req() req: Request & { user: AuthenticatedUser }) {
    return this.green.getSustainabilitySummary(req.user.userId);
  }
}
