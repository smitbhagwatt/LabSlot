import { defineConfig } from '@playwright/test';

const baseURL = 'http://127.0.0.1:3101';

export default defineConfig({
  testDir: './e2e',
  workers: 1,
  use: {
    baseURL,
    launchOptions: { executablePath: process.env.CHROMIUM_PATH || undefined }
  },
  webServer: {
    command: 'node server/scripts/demo.js',
    env: { PORT: '3101' },
    url: baseURL + '/api/health',
    timeout: 180000
  }
});
