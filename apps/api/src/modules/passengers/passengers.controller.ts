import { Body, Controller, Delete, Get, Param, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import type { AuthenticatedUser } from '../auth/auth.types';
import { JwtAuthGuard } from '../auth/jwt.strategy';
import {
  type EmergencyContactItem,
  type PassengerPreferencesDto,
  PassengersService,
  type SavedAddressItem,
} from './passengers.service';

@ApiTags('Passengers')
@Controller('passengers')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class PassengersController {
  constructor(private readonly passengers: PassengersService) {}

  @Get('preferences')
  @ApiOperation({ summary: 'Get passenger ride, notification, and privacy preferences' })
  getPreferences(@Req() req: Request & { user: AuthenticatedUser }) {
    return this.passengers.getPreferences(req.user.userId);
  }

  @Patch('preferences')
  @ApiOperation({ summary: 'Update passenger preferences' })
  updatePreferences(
    @Req() req: Request & { user: AuthenticatedUser },
    @Body() body: Partial<PassengerPreferencesDto>,
  ) {
    return this.passengers.updatePreferences(req.user.userId, body);
  }

  @Get('emergency-contacts')
  @ApiOperation({ summary: 'List trusted emergency contacts' })
  listContacts(@Req() req: Request & { user: AuthenticatedUser }) {
    return this.passengers.listEmergencyContacts(req.user.userId);
  }

  @Post('emergency-contacts')
  @ApiOperation({ summary: 'Add a trusted emergency contact' })
  addContact(
    @Req() req: Request & { user: AuthenticatedUser },
    @Body() body: Omit<EmergencyContactItem, 'id'>,
  ) {
    return this.passengers.addEmergencyContact(req.user.userId, body);
  }

  @Delete('emergency-contacts/:id')
  @ApiOperation({ summary: 'Remove an emergency contact' })
  removeContact(@Req() req: Request & { user: AuthenticatedUser }, @Param('id') id: string) {
    return this.passengers.removeEmergencyContact(req.user.userId, id);
  }

  @Get('addresses')
  @ApiOperation({ summary: 'List saved Home, Work, and Favourite addresses' })
  listAddresses(@Req() req: Request & { user: AuthenticatedUser }) {
    return this.passengers.listSavedAddresses(req.user.userId);
  }

  @Post('addresses')
  @ApiOperation({ summary: 'Save a Home, Work, or Favourite address' })
  addAddress(
    @Req() req: Request & { user: AuthenticatedUser },
    @Body() body: Omit<SavedAddressItem, 'id'>,
  ) {
    return this.passengers.addSavedAddress(req.user.userId, body);
  }

  @Delete('addresses/:id')
  @ApiOperation({ summary: 'Delete a saved address' })
  removeAddress(@Req() req: Request & { user: AuthenticatedUser }, @Param('id') id: string) {
    return this.passengers.removeSavedAddress(req.user.userId, id);
  }
}
