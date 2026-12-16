import { randomUUID } from 'node:crypto';
import { Injectable, NotFoundException } from '@nestjs/common';
import {
  MockEmailAdapter,
  MockPushAdapter,
  MockSmsAdapter,
  type NotificationCategory,
  type NotificationChannel,
  type NotificationDeliveryReceipt,
  NotificationDispatcher,
} from '@yatri/notifications';
import { PrismaService } from '../../common/prisma.service';

export interface NotificationInboxItem {
  id: string;
  userId: string;
  channel: NotificationChannel;
  category: NotificationCategory;
  title: string;
  body: string;
  dedupKey: string;
  isSimulated: boolean;
  readAtIso: string | null;
  createdAtIso: string;
}

export interface SendNotificationInput {
  userId: string;
  channel: NotificationChannel;
  category: NotificationCategory;
  title: string;
  body: string;
  recipientAddress?: string;
  deduplicationKey?: string;
}

@Injectable()
export class NotificationsService {
  private readonly emailAdapter = new MockEmailAdapter();
  private readonly smsAdapter = new MockSmsAdapter();
  private readonly pushAdapter = new MockPushAdapter();
  private readonly dispatcher: NotificationDispatcher;
  private readonly inbox: NotificationInboxItem[] = [];
  private readonly receipts: NotificationDeliveryReceipt[] = [];

  constructor(private readonly prisma: PrismaService) {
    this.dispatcher = new NotificationDispatcher({
      maxRetries: 3,
      adapters: {
        EMAIL: this.emailAdapter,
        SMS: this.smsAdapter,
        PUSH: this.pushAdapter,
      },
    });
  }

  async send(input: SendNotificationInput): Promise<{
    receipt: NotificationDeliveryReceipt;
    notification: NotificationInboxItem | null;
  }> {
    const receipt = await this.dispatcher.dispatch(input);
    this.receipts.push(receipt);

    if (receipt.status === 'DEDUPLICATED' || receipt.status === 'FAILED_DEAD_LETTER') {
      return { receipt, notification: null };
    }

    const item: NotificationInboxItem = {
      id: `notif_${randomUUID()}`,
      userId: input.userId,
      channel: input.channel,
      category: input.category,
      title: input.title,
      body: input.body,
      dedupKey: receipt.deduplicationKey,
      isSimulated: receipt.isSimulated,
      readAtIso: null,
      createdAtIso: receipt.processedAtIso,
    };

    if (this.prisma.isConnected()) {
      await this.prisma.notification.create({
        data: {
          id: item.id,
          userId: item.userId,
          channel: item.channel,
          title: item.title,
          body: item.body,
          dedupKey: item.dedupKey,
          isSimulated: item.isSimulated,
          deliveredAt: new Date(item.createdAtIso),
        },
      });
    }

    this.inbox.push(item);
    return { receipt, notification: item };
  }

  listForUser(userId: string, unreadOnly = false): NotificationInboxItem[] {
    return this.inbox
      .filter((n) => n.userId === userId && (!unreadOnly || n.readAtIso === null))
      .sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));
  }

  getUnreadCount(userId: string): { unreadCount: number } {
    const unreadCount = this.inbox.filter(
      (n) => n.userId === userId && n.readAtIso === null,
    ).length;
    return { unreadCount };
  }

  markRead(userId: string, notificationId: string): NotificationInboxItem {
    const item = this.inbox.find((n) => n.id === notificationId && n.userId === userId);
    if (!item) {
      throw new NotFoundException('Notification not found');
    }
    if (!item.readAtIso) {
      item.readAtIso = new Date().toISOString();
    }
    return item;
  }

  markAllRead(userId: string): { updated: number } {
    const nowIso = new Date().toISOString();
    let updated = 0;
    for (const item of this.inbox) {
      if (item.userId === userId && item.readAtIso === null) {
        item.readAtIso = nowIso;
        updated += 1;
      }
    }
    return { updated };
  }

  getDeliveryDiagnostics() {
    return {
      totalReceipts: this.receipts.length,
      deadLetters: this.dispatcher.getDeadLetters(),
      mockEmailCount: this.emailAdapter.sentLog.length,
      mockSmsCount: this.smsAdapter.sentLog.length,
      mockPushCount: this.pushAdapter.sentLog.length,
      simulatedNotice: 'Local EMAIL/SMS/PUSH adapters run in simulated mode unless configured.',
    };
  }
}
