import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  Req,
  UseGuards,
  UsePipes,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { parcelDeliverySchema } from '@yatri/validation';
import { ZodValidationPipe } from '../../common/zod-validation.pipe';
import type { AuthenticatedUser } from '../auth/auth.types';
import { JwtAuthGuard } from '../auth/jwt.strategy';
import { ParcelsService } from './parcels.service';

@ApiTags('YATRI Express Parcels')
@Controller('parcels')
export class ParcelsController {
  constructor(private readonly parcels: ParcelsService) {}

  @Get('policy')
  @ApiOperation({ summary: 'Get prohibited-items list and dual-OTP parcel delivery policy' })
  getPolicy() {
    return this.parcels.getPolicy();
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Book Express parcel pickup & delivery with prohibited-item guard' })
  @UsePipes(new ZodValidationPipe(parcelDeliverySchema))
  bookParcel(
    @Req() req: Request & { user: AuthenticatedUser },
    @Body() body: Parameters<ParcelsService['bookParcel']>[1],
  ) {
    return this.parcels.bookParcel(req.user.userId, body);
  }

  @Get()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List authenticated sender parcel deliveries' })
  listMine(@Req() req: Request & { user: AuthenticatedUser }) {
    return this.parcels.listMine(req.user.userId);
  }

  @Post(':id/pickup')
  @HttpCode(200)
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Verify Express pickup OTP and mark PICKED_UP' })
  confirmPickup(@Param('id') id: string, @Body() body: { otp: string }) {
    return this.parcels.confirmPickup(id, body.otp ?? '');
  }

  @Post(':id/deliver')
  @HttpCode(200)
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Verify Express delivery OTP and record proof-of-delivery' })
  confirmDelivery(@Param('id') id: string, @Body() body: { otp: string; proofNote?: string }) {
    return this.parcels.confirmDelivery(
      id,
      body.otp ?? '',
      body.proofNote ?? 'Delivered to recipient gate',
    );
  }
}
