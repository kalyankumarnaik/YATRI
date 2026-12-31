import { spawn, spawnSync } from 'node:child_process';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '../..');
const apiDir = path.resolve(rootDir, 'apps/api');
const port = Number(process.env.BENCH_PORT ?? 4110);
const baseUrl = `http://127.0.0.1:${port}/api/v1`;

function waitForHealth(url, timeoutMs = 30_000) {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const ping = () => {
      http
        .get(url, (res) => {
          res.resume();
          if (res.statusCode && res.statusCode < 500) {
            resolve(undefined);
          } else {
            setTimeout(ping, 250);
          }
        })
        .on('error', () => {
          if (Date.now() - start > timeoutMs) {
            reject(new Error(`Timed out waiting for ${url}`));
          } else {
            setTimeout(ping, 250);
          }
        });
    };
    ping();
  });
}

function percentile(sorted, p) {
  if (sorted.length === 0) return 0;
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1));
  return Number(sorted[idx].toFixed(2));
}

async function benchEndpoint({ name, method, url, body, totalRequests = 80, concurrency = 8 }) {
  const latencies = [];
  let okCount = 0;
  let rateLimitedCount = 0;
  let otherErrorCount = 0;
  let nextIdx = 0;

  const startedAll = performance.now();

  async function worker() {
    while (true) {
      const myIdx = nextIdx;
      nextIdx += 1;
      if (myIdx >= totalRequests) break;

      const t0 = performance.now();
      const res = await fetch(url, {
        method,
        headers: body ? { 'Content-Type': 'application/json' } : undefined,
        body: body ? JSON.stringify(body) : undefined,
      });
      await res.arrayBuffer();
      const dt = performance.now() - t0;
      latencies.push(dt);

      if (res.ok) okCount += 1;
      else if (res.status === 429) rateLimitedCount += 1;
      else otherErrorCount += 1;
    }
  }

  await Promise.all(Array.from({ length: concurrency }, () => worker()));
  const elapsedSec = Math.max(0.001, (performance.now() - startedAll) / 1000);
  const sorted = [...latencies].sort((a, b) => a - b);
  const meanMs = sorted.reduce((acc, v) => acc + v, 0) / Math.max(1, sorted.length);

  return {
    name,
    method,
    totalRequests,
    concurrency,
    okCount,
    rateLimitedCount,
    otherErrorCount,
    reqPerSec: Number((totalRequests / elapsedSec).toFixed(1)),
    meanMs: Number(meanMs.toFixed(2)),
    p50Ms: percentile(sorted, 50),
    p95Ms: percentile(sorted, 95),
    p99Ms: percentile(sorted, 99),
  };
}

const server = spawn('node', ['dist/main.js'], {
  cwd: apiDir,
  stdio: 'ignore',
  env: {
    ...process.env,
    API_PORT: String(port),
    SKIP_DB_CONNECT: 'true',
    NODE_ENV: 'test',
  },
});

try {
  await waitForHealth(`${baseUrl}/health`);

  const scenarios = [
    { name: 'GET /api/v1/health', method: 'GET', url: `${baseUrl}/health` },
    {
      name: 'GET /api/v1/locations/zones (TTL cached)',
      method: 'GET',
      url: `${baseUrl}/locations/zones`,
    },
    {
      name: 'GET /api/v1/pricing/categories (TTL cached)',
      method: 'GET',
      url: `${baseUrl}/pricing/categories`,
    },
    {
      name: 'POST /api/v1/pricing/estimate (9 categories)',
      method: 'POST',
      url: `${baseUrl}/pricing/estimate`,
      body: {
        pickup: { lat: 12.9756, lng: 77.6066 },
        destination: { lat: 12.9352, lng: 77.6245 },
      },
    },
  ];

  const results = [];
  for (const s of scenarios) {
    results.push(await benchEndpoint(s));
  }

  const report = {
    measuredAtIso: new Date().toISOString(),
    environment: {
      nodeVersion: process.version,
      platform: `${os.platform()} ${os.release()} (${os.arch()})`,
      cpuModel: os.cpus()[0]?.model ?? 'unknown',
      cpuCores: os.cpus().length,
      totalMemoryGb: Number((os.totalmem() / 1024 ** 3).toFixed(1)),
      apiMode: 'NestJS 11 local production build (SKIP_DB_CONNECT=true, in-memory/TTL cache)',
    },
    results,
  };

  console.log(JSON.stringify(report, null, 2));
} finally {
  if (server.pid) {
    if (process.platform === 'win32') {
      spawnSync('taskkill', ['/PID', String(server.pid), '/T', '/F'], { stdio: 'ignore' });
    } else {
      server.kill('SIGTERM');
    }
  }
}
