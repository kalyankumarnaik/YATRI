import { Body, Controller, Delete, Get, Patch, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import type { AuthenticatedUser } from '../auth/auth.types';
import { JwtAuthGuard } from '../auth/jwt.strategy';
import { UsersService } from './users.service';

@ApiTags('Users')
@Controller('users')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get('me')
  @ApiOperation({ summary: 'Get current user profile' })
  getMe(@Req() req: Request & { user: AuthenticatedUser }) {
    return this.users.getMe(req.user.userId);
  }

  @Patch('me')
  @ApiOperation({ summary: 'Update name, language, or validated avatar URL' })
  updateMe(
    @Req() req: Request & { user: AuthenticatedUser },
    @Body() body: { fullName?: string; preferredLang?: string; avatarUrl?: string },
  ) {
    return this.users.updateMe(req.user.userId, body);
  }

  @Get('me/export')
  @ApiOperation({ summary: 'Export user account data in portable JSON format' })
  exportMe(@Req() req: Request & { user: AuthenticatedUser }) {
    return this.users.exportMyData(req.user.userId);
  }

  @Delete('me')
  @ApiOperation({ summary: 'Deactivate and soft-delete current user account' })
  deleteMe(@Req() req: Request & { user: AuthenticatedUser }) {
    return this.users.deleteMyAccount(req.user.userId);
  }
}
