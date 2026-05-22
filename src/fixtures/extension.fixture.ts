import * as fs from 'fs';
import * as os from 'os';
import { chromium, test as base, type BrowserContext } from '@playwright/test';
import { ExtensionLoginPage } from '../pages/extension/ExtensionLoginPage';
import { ExtensionHomePage } from '../pages/extension/ExtensionHomePage';
import { EXTENSION_DIST_PATH } from '../config/constants';

type ExtensionContext = {
  page: ReturnType<BrowserContext['pages']>[number];
  extensionId: string;
  popupUrl: string;
};

type ExtensionFixtures = {
  extensionContext: ExtensionContext;
  extensionLoginPage: ExtensionLoginPage;
  extensionHomePage: ExtensionHomePage;
};

export const test = base.extend<ExtensionFixtures>({
  extensionContext: async ({}, use) => {
    const userDataDir = fs.mkdtempSync(os.tmpdir() + '/pw-impact-ext-');
    let context: BrowserContext | undefined;

    try {
      context = await chromium.launchPersistentContext(userDataDir, {
        channel: 'chromium',
        headless: false,
        args: [
          `--disable-extensions-except=${EXTENSION_DIST_PATH}`,
          `--load-extension=${EXTENSION_DIST_PATH}`,
          // NOTE: --disable-background-networking MUST NOT be used here.
          // It blocks service worker fetch() and causes an infinite spinner.
          '--disable-background-timer-throttling',
          '--disable-sync',
          '--no-sandbox',
          '--disable-setuid-sandbox',
        ],
      });

      // Close the afterInstall tab the extension opens on first run.
      await context.waitForEvent('page', { timeout: 5_000 }).catch(() => {});
      for (const p of context.pages()) {
        if (p.url().startsWith('chrome-extension://') || p.url().includes('afterInstall')) {
          await p.close();
        }
      }

      // Resolve the dynamic popup URL via the service worker.
      // use_dynamic_url:true in the manifest blocks the static chrome-extension://ID URL in iframes.
      let [worker] = context.serviceWorkers();
      if (!worker) {
        worker = await context.waitForEvent('serviceworker', { timeout: 15_000 });
      }
      const extensionId = worker.url().split('/')[2];
      const popupUrl: string = await worker.evaluate(
        () => (globalThis as any).chrome.runtime.getURL('index.html'),
      );

      const page = context.pages()[0] ?? (await context.newPage());
      await page.goto('about:blank');

      await use({ page, extensionId, popupUrl });
    } finally {
      await context?.close();
      fs.rmSync(userDataDir, { recursive: true, force: true });
    }
  },

  extensionLoginPage: async ({ extensionContext }, use) => {
    await use(
      new ExtensionLoginPage(
        extensionContext.page,
        extensionContext.extensionId,
        extensionContext.popupUrl,
      ),
    );
  },

  extensionHomePage: async ({ extensionContext }, use) => {
    await use(
      new ExtensionHomePage(
        extensionContext.page,
        extensionContext.extensionId,
        extensionContext.popupUrl,
      ),
    );
  },
});

export { expect } from '@playwright/test';
