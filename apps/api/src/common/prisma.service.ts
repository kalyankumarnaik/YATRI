import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@yatri/database';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);
  private connected = false;

  async onModuleInit(): Promise<void> {
    if (!process.env.DATABASE_URL || process.env.SKIP_DB_CONNECT === 'true') {
      this.logger.warn(
        'DATABASE_URL not active or SKIP_DB_CONNECT=true; skipping eager DB connect',
      );
      return;
    }
    try {
      await this.$connect();
      this.connected = true;
    } catch (error) {
      this.logger.warn(`Database connection deferred: ${(error as Error).message}`);
    }
  }

  async onModuleDestroy(): Promise<void> {
    if (this.connected) {
      await this.$disconnect();
    }
  }

  isConnected(): boolean {
    return this.connected;
  }
}
