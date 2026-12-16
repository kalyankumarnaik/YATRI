import { describe, expect, it } from 'vitest';
import {
  type ChannelAdapter,
  MockEmailAdapter,
  MockSmsAdapter,
  NotificationDispatcher,
} from '../index';

describe('@yatri/notifications', () => {
  it('dispatches mock email and SMS notifications and deduplicates identical keys', async () => {
    const emailAdapter = new MockEmailAdapter();
    const smsAdapter = new MockSmsAdapter();
    const dispatcher = new NotificationDispatcher({
      adapters: { EMAIL: emailAdapter, SMS: smsAdapter },
    });

    const first = await dispatcher.dispatch({
      userId: 'usr-1',
      channel: 'EMAIL',
      category: 'RIDE_CONFIRMED',
      title: 'Ride Confirmed',
      body: 'Your YATRI Mini ride is confirmed.',
      deduplicationKey: 'ride-conf-101',
    });
    expect(first.status).toBe('DELIVERED');
    expect(first.isSimulated).toBe(true);
    expect(emailAdapter.sentLog).toHaveLength(1);

    const dup = await dispatcher.dispatch({
      userId: 'usr-1',
      channel: 'EMAIL',
      category: 'RIDE_CONFIRMED',
      title: 'Ride Confirmed',
      body: 'Duplicate emission should be dropped.',
      deduplicationKey: 'ride-conf-101',
    });
    expect(dup.status).toBe('DEDUPLICATED');
    expect(emailAdapter.sentLog).toHaveLength(1);

    const sms = await dispatcher.dispatch({
      userId: 'usr-1',
      channel: 'SMS',
      category: 'DRIVER_ARRIVED',
      title: 'Captain Arrived',
      body: 'OTP is 4821.',
    });
    expect(sms.status).toBe('DELIVERED');
    expect(smsAdapter.sentLog).toHaveLength(1);
  });

  it('retries transient adapter errors and records dead-letter failures after maxRetries', async () => {
    let calls = 0;
    const flakyAdapter: ChannelAdapter = {
      name: 'flaky-push',
      isSimulated: true,
      async send() {
        calls += 1;
        if (calls < 3) {
          throw new Error('Upstream push gateway timeout');
        }
      },
    };

    const permanentlyBroken: ChannelAdapter = {
      name: 'down-sms',
      isSimulated: true,
      async send() {
        throw new Error('SMS carrier unreachable');
      },
    };

    const dispatcher = new NotificationDispatcher({
      maxRetries: 3,
      adapters: { PUSH: flakyAdapter, SMS: permanentlyBroken },
    });

    const recovered = await dispatcher.dispatch({
      userId: 'usr-2',
      channel: 'PUSH',
      category: 'COMMUTE_REMINDER',
      title: 'Morning Commute',
      body: 'Scheduled ride departs in 15 mins.',
    });
    expect(recovered.status).toBe('DELIVERED');
    expect(recovered.attempts).toBe(3);

    const dead = await dispatcher.dispatch({
      userId: 'usr-2',
      channel: 'SMS',
      category: 'SAFETY_ALERT',
      title: 'Safety Check-in',
      body: 'Respond to NightGuard check-in.',
    });
    expect(dead.status).toBe('FAILED_DEAD_LETTER');
    expect(dispatcher.getDeadLetters()).toHaveLength(1);
  });
});
