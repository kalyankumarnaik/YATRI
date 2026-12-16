import { buildIdempotencyKey } from '@yatri/utils/security';

export type NotificationChannel = 'IN_APP' | 'EMAIL' | 'SMS' | 'PUSH';

export type NotificationCategory =
  | 'RIDE_CONFIRMED'
  | 'DRIVER_ASSIGNED'
  | 'DRIVER_ARRIVED'
  | 'RIDE_COMPLETED'
  | 'PAYMENT_CONFIRMED'
  | 'SUBSCRIPTION_EXPIRY'
  | 'COMMUTE_REMINDER'
  | 'SAFETY_ALERT'
  | 'DOCUMENT_EXPIRY'
  | 'SUPPORT_UPDATE';

export interface NotificationDispatchRequest {
  userId: string;
  channel: NotificationChannel;
  category: NotificationCategory;
  title: string;
  body: string;
  recipientAddress?: string;
  deduplicationKey?: string;
  metadata?: Record<string, unknown>;
}

export interface NotificationDeliveryReceipt {
  deliveryId: string;
  deduplicationKey: string;
  userId: string;
  channel: NotificationChannel;
  category: NotificationCategory;
  status: 'DELIVERED' | 'DEDUPLICATED' | 'FAILED_DEAD_LETTER';
  attempts: number;
  provider: string;
  isSimulated: boolean;
  errorMessage?: string;
  processedAtIso: string;
}

export interface ChannelAdapter {
  readonly name: string;
  readonly isSimulated: boolean;
  send(request: NotificationDispatchRequest): Promise<void>;
}

export class MockEmailAdapter implements ChannelAdapter {
  readonly name = 'yatri-mock-email';
  readonly isSimulated = true;
  readonly sentLog: Array<NotificationDispatchRequest & { sentAtIso: string }> = [];

  async send(request: NotificationDispatchRequest): Promise<void> {
    this.sentLog.push({ ...request, sentAtIso: new Date().toISOString() });
  }
}

export class MockSmsAdapter implements ChannelAdapter {
  readonly name = 'yatri-mock-sms';
  readonly isSimulated = true;
  readonly sentLog: Array<NotificationDispatchRequest & { sentAtIso: string }> = [];

  async send(request: NotificationDispatchRequest): Promise<void> {
    this.sentLog.push({ ...request, sentAtIso: new Date().toISOString() });
  }
}

export class MockPushAdapter implements ChannelAdapter {
  readonly name = 'yatri-mock-webpush';
  readonly isSimulated = true;
  readonly sentLog: Array<NotificationDispatchRequest & { sentAtIso: string }> = [];

  async send(request: NotificationDispatchRequest): Promise<void> {
    this.sentLog.push({ ...request, sentAtIso: new Date().toISOString() });
  }
}

export interface DispatcherOptions {
  maxRetries?: number;
  adapters?: Partial<Record<NotificationChannel, ChannelAdapter>>;
}

export class NotificationDispatcher {
  private readonly maxRetries: number;
  private readonly seenKeys = new Set<string>();
  private readonly deadLetters: NotificationDeliveryReceipt[] = [];
  private readonly adapters: Partial<Record<NotificationChannel, ChannelAdapter>>;

  constructor(options: DispatcherOptions = {}) {
    this.maxRetries = Math.max(1, options.maxRetries ?? 3);
    this.adapters = {
      EMAIL: options.adapters?.EMAIL ?? new MockEmailAdapter(),
      SMS: options.adapters?.SMS ?? new MockSmsAdapter(),
      PUSH: options.adapters?.PUSH ?? new MockPushAdapter(),
      IN_APP: options.adapters?.IN_APP,
    };
  }

  buildDedupKey(req: NotificationDispatchRequest): string {
    return (
      req.deduplicationKey ??
      buildIdempotencyKey('notif', req.userId, req.channel, req.category, req.title)
    );
  }

  async dispatch(req: NotificationDispatchRequest): Promise<NotificationDeliveryReceipt> {
    const dedupKey = this.buildDedupKey(req);
    const nowIso = new Date().toISOString();

    if (this.seenKeys.has(dedupKey)) {
      return {
        deliveryId: `dup_${dedupKey.slice(-12)}`,
        deduplicationKey: dedupKey,
        userId: req.userId,
        channel: req.channel,
        category: req.category,
        status: 'DEDUPLICATED',
        attempts: 0,
        provider: 'dedup-guard',
        isSimulated: true,
        processedAtIso: nowIso,
      };
    }

    const adapter = this.adapters[req.channel];
    if (!adapter) {
      this.seenKeys.add(dedupKey);
      return {
        deliveryId: `inapp_${dedupKey.slice(-12)}`,
        deduplicationKey: dedupKey,
        userId: req.userId,
        channel: req.channel,
        category: req.category,
        status: 'DELIVERED',
        attempts: 1,
        provider: 'yatri-in-app-inbox',
        isSimulated: false,
        processedAtIso: nowIso,
      };
    }

    let lastError = 'Unknown delivery failure';
    for (let attempt = 1; attempt <= this.maxRetries; attempt += 1) {
      try {
        await adapter.send(req);
        this.seenKeys.add(dedupKey);
        return {
          deliveryId: `dlv_${dedupKey.slice(-12)}`,
          deduplicationKey: dedupKey,
          userId: req.userId,
          channel: req.channel,
          category: req.category,
          status: 'DELIVERED',
          attempts: attempt,
          provider: adapter.name,
          isSimulated: adapter.isSimulated,
          processedAtIso: new Date().toISOString(),
        };
      } catch (err) {
        lastError = (err as Error).message;
      }
    }

    const failedReceipt: NotificationDeliveryReceipt = {
      deliveryId: `dlq_${dedupKey.slice(-12)}`,
      deduplicationKey: dedupKey,
      userId: req.userId,
      channel: req.channel,
      category: req.category,
      status: 'FAILED_DEAD_LETTER',
      attempts: this.maxRetries,
      provider: adapter.name,
      isSimulated: adapter.isSimulated,
      errorMessage: lastError,
      processedAtIso: new Date().toISOString(),
    };
    this.deadLetters.push(failedReceipt);
    return failedReceipt;
  }

  getDeadLetters(): readonly NotificationDeliveryReceipt[] {
    return [...this.deadLetters];
  }
}
