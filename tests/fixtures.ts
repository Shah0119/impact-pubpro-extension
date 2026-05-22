import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { test as base, chromium, type BrowserContext } from '@playwright/test';

const EXTENSION_PATH = path.join(__dirname, '../extension-dist');

type ExtensionFixtures = {
  context: BrowserContext;
  extensionId: string;
};

export const test = base.extend<ExtensionFixtures>({
  // Override the default context with one that loads the extension.
  // Each test gets its own isolated user-data-dir so tests don't share state.
  context: async ({}, use) => {
    const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pw-impact-ext-'));
    const context = await chromium.launchPersistentContext(userDataDir, {
      // Use Playwright's Chromium channel: branded Chrome blocks sideload flags.
      channel: 'chromium',
      headless: false,
      args: [
        `--disable-extensions-except=${EXTENSION_PATH}`,
        `--load-extension=${EXTENSION_PATH}`,
        // NOTE: --disable-background-networking MUST NOT be used here.
        // It blocks service worker fetch() and causes an infinite login spinner.
        '--disable-dev-shm-usage',
        '--renderer-process-limit=1',
      ],
    });
    await use(context);
    await context.close();
    fs.rmSync(userDataDir, { recursive: true, force: true });
  },

  // Resolve the dynamically assigned extension ID from the service worker
  extensionId: async ({ context }, use) => {
    let [background] = context.serviceWorkers();
    if (!background) {
      background = await context.waitForEvent('serviceworker', { timeout: 15_000 });
    }

    if (!background) {
      throw new Error('Extension service worker was not detected. Verify EXTENSION_PATH and manifest permissions.');
    }

    const extensionId = background.url().split('/')[2];
    await use(extensionId);
  },
});

export const expect = test.expect;
