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
import { UserRole } from '@yatri/types';
import { dispatchNotificationSchema } from '@yatri/validation';
import { ZodValidationPipe } from '../../common/zod-validation.pipe';
import type { AuthenticatedUser } from '../auth/auth.types';
import { JwtAuthGuard } from '../auth/jwt.strategy';
import { Roles, RolesGuard } from '../auth/roles.guard';
import { NotificationsService, type SendNotificationInput } from './notifications.service';

@ApiTags('Notifications')
@Controller('notifications')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class NotificationsController {
  constructor(private readonly notifications: NotificationsService) {}

  @Get()
  @ApiOperation({ summary: 'List authenticated user notifications' })
  listMine(
    @Req() req: Request & { user: AuthenticatedUser },
    @Query('unreadOnly') unreadOnly?: string,
  ) {
    return this.notifications.listForUser(req.user.userId, unreadOnly === 'true');
  }

  @Get('unread-count')
  @ApiOperation({ summary: 'Return unread notification count for caller' })
  unreadCount(@Req() req: Request & { user: AuthenticatedUser }) {
    return this.notifications.getUnreadCount(req.user.userId);
  }

  @Post(':id/read')
  @HttpCode(200)
  @ApiOperation({ summary: 'Mark single notification read' })
  markRead(@Req() req: Request & { user: AuthenticatedUser }, @Param('id') id: string) {
    return this.notifications.markRead(req.user.userId, id);
  }

  @Post('read-all')
  @HttpCode(200)
  @ApiOperation({ summary: 'Mark all unread notifications for caller as read' })
  markAllRead(@Req() req: Request & { user: AuthenticatedUser }) {
    return this.notifications.markAllRead(req.user.userId);
  }

  @Post('dispatch')
  @Roles(UserRole.ADMIN, UserRole.SUPPORT_AGENT)
  @ApiOperation({ summary: 'Admin/Support dispatch notification across IN_APP/EMAIL/SMS/PUSH' })
  @UsePipes(new ZodValidationPipe(dispatchNotificationSchema))
  dispatchNotification(@Body() body: SendNotificationInput) {
    return this.notifications.send(body);
  }

  @Get('diagnostics')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Inspect simulated email/SMS/push delivery log & dead letters' })
  getDiagnostics() {
    return this.notifications.getDeliveryDiagnostics();
  }
}
