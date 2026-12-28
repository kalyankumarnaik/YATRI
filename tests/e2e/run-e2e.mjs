import { spawn, spawnSync } from 'node:child_process';
import http from 'node:http';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '../..');
const webDir = path.resolve(rootDir, 'apps/web');
const port = Number(process.env.E2E_PORT ?? 3102);
const baseUrl = `http://127.0.0.1:${port}`;

function waitForServer(url, timeoutMs = 45_000) {
  const startedAt = Date.now();
  return new Promise((resolve, reject) => {
    const attempt = () => {
      http
        .get(url, (res) => {
          res.resume();
          resolve(undefined);
        })
        .on('error', () => {
          if (Date.now() - startedAt > timeoutMs) {
            reject(new Error(`Timed out waiting for ${url}`));
          } else {
            setTimeout(attempt, 350);
          }
        });
    };
    attempt();
  });
}

const server = spawn(
  'node',
  ['node_modules/next/dist/bin/next', 'start', '-H', '127.0.0.1', '-p', String(port)],
  {
    cwd: webDir,
    stdio: 'ignore',
    detached: false,
  },
);

let exitCode = 1;
try {
  await waitForServer(baseUrl);
  const res = spawnSync(
    process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm',
    ['exec', 'playwright', 'test', '-c', 'tests/e2e/playwright.config.ts'],
    {
      cwd: rootDir,
      stdio: 'inherit',
      shell: process.platform === 'win32',
      env: {
        ...process.env,
        PLAYWRIGHT_BASE_URL: baseUrl,
      },
    },
  );
  exitCode = res.status ?? 1;
} finally {
  if (server.pid) {
    if (process.platform === 'win32') {
      spawnSync('taskkill', ['/PID', String(server.pid), '/T', '/F'], { stdio: 'ignore' });
    } else {
      server.kill('SIGTERM');
    }
  }
}

process.exit(exitCode);
