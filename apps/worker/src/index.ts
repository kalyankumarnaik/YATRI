import { Queue, Worker, type ConnectionOptions } from 'bullmq';
import { NotificationDispatcher } from '@yatri/notifications';
import {
  type CarbonReportJob,
  type CommuteTriggerJob,
  type DocumentExpiryJob,
  type FareLockExpiryJob,
  type MatchingTimeoutJob,
  type NotificationDispatchJob,
  type TelemetrySimulationJob,
  YATRI_QUEUES,
} from './queues.js';
import {
  processCarbonReport,
  processCommuteTrigger,
  processDocumentExpiry,
  processFareLockExpiry,
  processMatchingTimeout,
  processNotificationDispatch,
  processTelemetrySimulation,
} from './processors.js';

export function buildRedisConnection(): ConnectionOptions {
  const redisUrl = process.env.REDIS_URL ?? 'redis://127.0.0.1:6379';
  const parsed = new URL(redisUrl);
  return {
    host: parsed.hostname,
    port: Number(parsed.port || 6379),
    password: parsed.password || undefined,
    maxRetriesPerRequest: null,
  };
}

export async function startWorkerRuntime(): Promise<{ shutdown: () => Promise<void> }> {
  const connection = buildRedisConnection();
  const dispatcher = new NotificationDispatcher({ maxRetries: 3 });

  const workers: Worker[] = [
    new Worker<MatchingTimeoutJob>(
      YATRI_QUEUES.MATCHING_TIMEOUT,
      async (job) => processMatchingTimeout(job.data),
      { connection },
    ),
    new Worker<FareLockExpiryJob>(
      YATRI_QUEUES.FARELOCK_EXPIRY,
      async (job) => processFareLockExpiry(job.data),
      { connection },
    ),
    new Worker<CommuteTriggerJob>(
      YATRI_QUEUES.COMMUTE_TRIGGERS,
      async (job) => processCommuteTrigger(job.data),
      { connection },
    ),
    new Worker<TelemetrySimulationJob>(
      YATRI_QUEUES.TELEMETRY_SIMULATION,
      async (job) => processTelemetrySimulation(job.data),
      { connection },
    ),
    new Worker<CarbonReportJob>(
      YATRI_QUEUES.CARBON_REPORTS,
      async (job) => processCarbonReport(job.data),
      { connection },
    ),
    new Worker<DocumentExpiryJob>(
      YATRI_QUEUES.DOCUMENT_EXPIRY,
      async (job) => processDocumentExpiry(job.data, dispatcher),
      { connection },
    ),
    new Worker<NotificationDispatchJob>(
      YATRI_QUEUES.NOTIFICATIONS_DISPATCH,
      async (job) => processNotificationDispatch(job.data, dispatcher),
      { connection },
    ),
  ];

  const dlq = new Queue('yatri.dead-letter', { connection });
  for (const w of workers) {
    w.on('failed', (job, err) => {
      console.error(`[Worker ${w.name}] Job ${job?.id ?? 'unknown'} failed:`, err.message);
    });
  }

  console.info(`YATRI BullMQ worker initialized with ${workers.length} processors`);

  return {
    shutdown: async () => {
      await Promise.allSettled([...workers.map((w) => w.close()), dlq.close()]);
      console.info('YATRI BullMQ worker gracefully shut down');
    },
  };
}

const isMain =
  typeof process !== 'undefined' &&
  process.argv[1] &&
  import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/'));

if (isMain) {
  void startWorkerRuntime().then((runtime) => {
    const handleSignal = () => {
      void runtime.shutdown().then(() => process.exit(0));
    };
    process.on('SIGINT', handleSignal);
    process.on('SIGTERM', handleSignal);
  });
}
