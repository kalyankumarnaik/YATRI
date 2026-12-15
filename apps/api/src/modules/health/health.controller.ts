import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { PrismaService } from '../../common/prisma.service';

@ApiTags('Health')
@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @ApiOperation({ summary: 'Liveness check for YATRI API' })
  getHealth() {
    return {
      status: 'ok',
      service: 'yatri-api',
      version: '1.0.0',
      timestamp: new Date().toISOString(),
    };
  }

  @Get('ready')
  @ApiOperation({ summary: 'Readiness probe reporting database and simulation configuration' })
  getReadiness() {
    return {
      status: 'ready',
      databaseConnected: this.prisma.isConnected(),
      paymentMode: process.env.PAYMENT_MODE ?? 'sandbox',
      telemetrySimulated: process.env.SIMULATE_DRIVER_TELEMETRY !== 'false',
      timestamp: new Date().toISOString(),
    };
  }
}
