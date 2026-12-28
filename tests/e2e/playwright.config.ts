import path from 'node:path';
import { defineConfig, devices } from '@playwright/test';

const baseUrl = process.env.PLAYWRIGHT_BASE_URL ?? 'http://127.0.0.1:3100';
const webAppDir = path.resolve(__dirname, '../../apps/web');
const browserChannel =
  !process.env.CI && process.platform === 'win32'
    ? (process.env.PLAYWRIGHT_CHANNEL ?? 'chrome')
    : undefined;

export default defineConfig({
  testDir: '.',
  testMatch: '**/*.spec.ts',
  timeout: 45_000,
  expect: {
    timeout: 10_000,
  },
  fullyParallel: false,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list']],
  use: {
    baseURL: baseUrl,
    trace: 'retain-on-failure',
    ...(browserChannel ? { channel: browserChannel } : {}),
  },
  projects: [
    {
      name: 'chromium-desktop',
      use: { ...devices['Desktop Chrome'], ...(browserChannel ? { channel: browserChannel } : {}) },
    },
    {
      name: 'chromium-mobile',
      use: { ...devices['Pixel 5'], ...(browserChannel ? { channel: browserChannel } : {}) },
    },
  ],
  webServer: process.env.PLAYWRIGHT_BASE_URL
    ? undefined
    : {
        command: 'node node_modules/next/dist/bin/next start -H 127.0.0.1 -p 3100',
        cwd: webAppDir,
        url: baseUrl,
        reuseExistingServer: !process.env.CI,
        timeout: 60_000,
      },
});
