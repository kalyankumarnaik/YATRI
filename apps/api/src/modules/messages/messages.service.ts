import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import type { UserRole } from '@yatri/types';
import { PrismaService } from '../../common/prisma.service';
import { RidesService } from '../rides/rides.service';

export interface RideChatMessage {
  id: string;
  rideId: string;
  senderId: string;
  senderRole: UserRole;
  content: string;
  createdAtIso: string;
}

@Injectable()
export class MessagesService {
  private readonly memMessages = new Map<string, RideChatMessage[]>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly ridesService: RidesService,
  ) {}

  private sanitizeContent(raw: string): string {
    // Prevent accidental leakage of raw 13-19 digit card numbers inside ride chat
    return raw.replace(/\b(?:\d[ -]*?){13,19}\b/g, '[REDACTED_CARD]').trim();
  }

  async sendMessage(
    rideId: string,
    senderId: string,
    senderRole: UserRole,
    rawContent: string,
  ): Promise<RideChatMessage> {
    this.ridesService.getRideOrThrow(rideId, senderId, senderRole);
    const content = this.sanitizeContent(rawContent);
    const entry: RideChatMessage = {
      id: `msg_${randomUUID()}`,
      rideId,
      senderId,
      senderRole,
      content,
      createdAtIso: new Date().toISOString(),
    };

    if (this.prisma.isConnected()) {
      await this.prisma.message.create({
        data: {
          id: entry.id,
          rideId,
          senderId,
          body: content,
        },
      });
    }

    const existing = this.memMessages.get(rideId) ?? [];
    existing.push(entry);
    this.memMessages.set(rideId, existing);
    return entry;
  }

  listMessages(rideId: string, callerId: string, callerRole: UserRole): RideChatMessage[] {
    this.ridesService.getRideOrThrow(rideId, callerId, callerRole);
    return [...(this.memMessages.get(rideId) ?? [])];
  }
}
