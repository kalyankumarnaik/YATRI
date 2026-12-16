import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
  UsePipes,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { recurringCommuteSchema } from '@yatri/validation';
import { ZodValidationPipe } from '../../common/zod-validation.pipe';
import type { AuthenticatedUser } from '../auth/auth.types';
import { JwtAuthGuard } from '../auth/jwt.strategy';
import { CommutesService } from './commutes.service';

@ApiTags('YATRI Commute')
@Controller('commutes')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class CommutesController {
  constructor(private readonly commutes: CommutesService) {}

  @Post()
  @ApiOperation({ summary: 'Create recurring office/college commute schedule with exceptions' })
  @UsePipes(new ZodValidationPipe(recurringCommuteSchema))
  createCommute(
    @Req() req: Request & { user: AuthenticatedUser },
    @Body() body: Parameters<CommutesService['createCommute']>[1],
  ) {
    return this.commutes.createCommute(req.user.userId, body);
  }

  @Get()
  @ApiOperation({ summary: 'List recurring commutes and monthly spend forecast' })
  listCommutes(@Req() req: Request & { user: AuthenticatedUser }) {
    return this.commutes.listCommutes(req.user.userId);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Modify pickup time, holiday exceptions, or pause schedule' })
  updateCommute(
    @Req() req: Request & { user: AuthenticatedUser },
    @Param('id') id: string,
    @Body() body: { pickupTimeLocal?: string; exceptionDatesIso?: string[]; isActive?: boolean },
  ) {
    return this.commutes.updateCommute(id, req.user.userId, body);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Cancel and remove recurring commute schedule' })
  deleteCommute(@Req() req: Request & { user: AuthenticatedUser }, @Param('id') id: string) {
    return this.commutes.deleteCommute(id, req.user.userId);
  }
}
