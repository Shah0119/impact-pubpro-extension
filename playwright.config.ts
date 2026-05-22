import path from 'path';
import { defineConfig } from '@playwright/test';
import { config as loadEnv } from 'dotenv';

loadEnv();

const EXTENSION_PATH = path.resolve(__dirname, './extension-dist');

export default defineConfig({
  testDir: './tests',
  globalSetup: './tests/global-setup.ts',
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  timeout: 120_000,
  expect: {
    timeout: 20_000,
  },
  reporter: [['list'], ['html', { open: 'never' }], ['allure-playwright', { outputFolder: 'allure-results' }]],
  use: {
    headless: false,
    channel: 'chromium',
    trace: 'retain-on-failure',
    actionTimeout: 30_000,
    screenshot: 'only-on-failure',
    
    navigationTimeout: 60_000,
    launchOptions: {
      args: [
        `--disable-extensions-except=${EXTENSION_PATH}`,
        `--load-extension=${EXTENSION_PATH}`,
        // NOTE: --disable-background-networking MUST NOT be used here.
        // It blocks service worker fetch() and causes an infinite login spinner.
        '--disable-background-timer-throttling',
        '--no-sandbox', // Bypasses the sandbox security layer
        '--disable-setuid-sandbox',
        '--disable-web-security', // Allows the extension to call its internal resources
        '--allow-running-insecure-content',
      ],
    },
  },
  projects: [
    {
      name: 'chrome-extension',
      use: {
        serviceWorkers: 'allow',
      },
    },
  ],
});
