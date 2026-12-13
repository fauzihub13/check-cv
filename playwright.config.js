import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './test',
  workers: 1,
  use: {
    baseURL: 'http://127.0.0.1:43619',
    ...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE && {
      launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE }
    })
  },
  webServer: {
    command: 'node --env-file-if-exists=.env.test.local test/server.js',
    url: 'http://127.0.0.1:43619',
    gracefulShutdown: { signal: 'SIGTERM', timeout: 3000 }
  }
});
