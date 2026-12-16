import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  Query,
  Req,
  UseGuards,
  UsePipes,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { TicketCategory, TicketPriority, TicketStatus, UserRole } from '@yatri/types';
import { supportTicketSchema } from '@yatri/validation';
import { ZodValidationPipe } from '../../common/zod-validation.pipe';
import type { AuthenticatedUser } from '../auth/auth.types';
import { JwtAuthGuard } from '../auth/jwt.strategy';
import { Roles, RolesGuard } from '../auth/roles.guard';
import { SupportService } from './support.service';

@ApiTags('Support Desk')
@Controller('support')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class SupportController {
  constructor(private readonly support: SupportService) {}

  @Post('tickets')
  @ApiOperation({ summary: 'Create a customer/captain support or lost-item ticket' })
  @UsePipes(new ZodValidationPipe(supportTicketSchema))
  createTicket(
    @Req() req: Request & { user: AuthenticatedUser },
    @Body()
    body: {
      rideId?: string;
      category: TicketCategory;
      priority: TicketPriority;
      subject: string;
      description: string;
    },
  ) {
    return this.support.createTicket(req.user.userId, req.user.email, body);
  }

  @Get('tickets')
  @ApiOperation({ summary: 'List support tickets with role-scoped PII & internal note redaction' })
  listTickets(
    @Req() req: Request & { user: AuthenticatedUser },
    @Query('status') status?: TicketStatus,
    @Query('category') category?: TicketCategory,
    @Query('priority') priority?: TicketPriority,
  ) {
    return this.support.listTickets(req.user.userId, req.user.role, {
      status,
      category,
      priority,
    });
  }

  @Get('tickets/:id')
  @ApiOperation({ summary: 'Inspect single support ticket' })
  getTicket(@Req() req: Request & { user: AuthenticatedUser }, @Param('id') id: string) {
    return this.support.getTicketOrThrow(id, req.user.userId, req.user.role);
  }

  @Post('tickets/:id/assign')
  @HttpCode(200)
  @Roles(UserRole.SUPPORT_AGENT, UserRole.ADMIN)
  @ApiOperation({ summary: 'Assign ticket to a Support Agent' })
  assignTicket(
    @Req() req: Request & { user: AuthenticatedUser },
    @Param('id') id: string,
    @Body() body: { agentId?: string },
  ) {
    return this.support.assignTicket(id, body.agentId ?? req.user.userId);
  }

  @Post('tickets/:id/messages')
  @HttpCode(200)
  @ApiOperation({ summary: 'Reply to ticket or record internal agent-only note' })
  addMessage(
    @Req() req: Request & { user: AuthenticatedUser },
    @Param('id') id: string,
    @Body() body: { body: string; isInternalNote?: boolean; nextStatus?: TicketStatus },
  ) {
    return this.support.addMessage(id, req.user.userId, req.user.role, body);
  }

  @Post('tickets/:id/escalate')
  @HttpCode(200)
  @Roles(UserRole.SUPPORT_AGENT, UserRole.ADMIN)
  @ApiOperation({ summary: 'Escalate urgent safety/refund dispute ticket' })
  escalateTicket(
    @Req() req: Request & { user: AuthenticatedUser },
    @Param('id') id: string,
    @Body() body: { reason?: string },
  ) {
    return this.support.escalateTicket(id, req.user.userId, body.reason ?? 'Safety escalation');
  }

  @Get('analytics')
  @Roles(UserRole.SUPPORT_AGENT, UserRole.ADMIN)
  @ApiOperation({ summary: 'Support ticket queue & resolution analytics' })
  analytics() {
    return this.support.getAnalytics();
  }
}
