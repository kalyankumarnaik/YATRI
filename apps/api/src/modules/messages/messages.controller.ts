import { Body, Controller, Get, Param, Post, Req, UseGuards, UsePipes } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { sendMessageSchema } from '@yatri/validation';
import { ZodValidationPipe } from '../../common/zod-validation.pipe';
import type { AuthenticatedUser } from '../auth/auth.types';
import { JwtAuthGuard } from '../auth/jwt.strategy';
import { MessagesService } from './messages.service';

@ApiTags('Messages')
@Controller('messages')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class MessagesController {
  constructor(private readonly messages: MessagesService) {}

  @Get('rides/:rideId')
  @ApiOperation({ summary: 'List privacy-safe in-app messages for a ride' })
  listMessages(@Req() req: Request & { user: AuthenticatedUser }, @Param('rideId') rideId: string) {
    return this.messages.listMessages(rideId, req.user.userId, req.user.role);
  }

  @Post('rides/:rideId')
  @ApiOperation({ summary: 'Send an in-app ride message (masks raw payment card sequences)' })
  @UsePipes(new ZodValidationPipe(sendMessageSchema))
  sendMessage(
    @Req() req: Request & { user: AuthenticatedUser },
    @Param('rideId') rideId: string,
    @Body() body: { content: string },
  ) {
    return this.messages.sendMessage(rideId, req.user.userId, req.user.role, body.content);
  }
}
