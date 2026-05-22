import { expect, type Frame, type Locator, type Page } from '@playwright/test';

const OVERLAY_SELECTOR = '#extension-overlay';

export class ExtensionPopupPage {
  readonly page: Page;
  readonly extensionId: string;
  readonly popupUrl: string;
  readonly userName: Locator;
  readonly passwordInput: Locator;
  readonly signInButton: Locator;
  // Home page locators (post-login generate-links view)
  readonly accountDropdown: Locator;
  readonly createLinkButton: Locator;

  constructor(page: Page, extensionId: string, popupUrl?: string) {
    this.page = page;
    this.extensionId = extensionId;
    // Prefer the caller-supplied dynamic URL (required when manifest uses
    // use_dynamic_url:true). Fall back to the static URL for local dev.
    this.popupUrl = popupUrl ?? `chrome-extension://${extensionId}/index.html`;
    
    // Locators scoped to the injected iframe.
    // Real DOM ids sourced from extension-dist/main.js (Login.jsx).
    const popupFrame = page.frameLocator(OVERLAY_SELECTOR);

    this.userName = popupFrame.locator('#impact-username');
    this.passwordInput = popupFrame.locator('#impact-password');
    // #impact-signin-button is on a React component — omit the 'button' tag
    // constraint so it matches regardless of which element the component renders.
    this.signInButton = popupFrame.locator('#impact-signin-button');
    // Home page: Landing on the linkg gen page
    this.accountDropdown = popupFrame.locator('#impact-account-dropdown');
    this.createLinkButton = popupFrame.locator('#impact-ext-partner-create-link-btn');
  }

  async openExtensionPopup(): Promise<void> {
    try {
      // 1. Inject the Iframe into the Merchant Page
      // Build the iframe URL replicating what the real content script passes:
      //   ?runid=<extensionId>  → required: prefixes chrome.runtime.sendMessage actions
      //   &url=<current_page>   → required: LinkGenerationHandler reads this to decide
      //                           which sub-route to render (/generate-link-for-brand or
      //                           /manual-link-generation). Without it pageURL2 stays "",
      //                           redirectToLinkView() never fires, and the app renders an
      //                           empty Fragment so #impact-account-dropdown never appears.
      const currentPageUrl = this.page.url();
      const popupUrlWithParams =
        `${this.popupUrl}?runid=${this.extensionId}&url=${encodeURIComponent(currentPageUrl)}`;
      await this.page.evaluate((popupUrl) => {
        let iframe = document.getElementById('extension-overlay') as HTMLIFrameElement | null;

        if (!iframe) {
          iframe = document.createElement('iframe');
          iframe.id = 'extension-overlay';
          document.body.appendChild(iframe);
        }

        iframe.src = popupUrl;
        iframe.style.position = 'fixed';
        iframe.style.top = '16px';
        iframe.style.right = '16px';
        iframe.style.width = '420px';
        iframe.style.height = '720px';
        iframe.style.border = '0';
        iframe.style.background = '#fff';
        iframe.style.zIndex = '2147483647';
        iframe.style.boxShadow = '0 12px 40px rgba(0, 0, 0, 0.25)';
      }, popupUrlWithParams);

      // 2. Wait for the iframe shell to exist
      const overlay = this.page.locator(OVERLAY_SELECTOR);
      await overlay.waitFor({ state: 'visible', timeout: 15_000 });

      // 3. Resolve the internal Frame and wait for content to load.
      // Extension iframes may not fire 'load' reliably — domcontentloaded is enough.
      const frame = await this.getPopupFrame();
      await frame.waitForLoadState('domcontentloaded', { timeout: 30_000 });

      // 4. Establish the MessageChannel port that the extension's main.js waits for
      // via `portReadyPromise`. Without this, every `sendToContentScript()` call inside
      // the React app (resize observers, getWindowHeight, etc.) hangs indefinitely.
      // The real content script does this in the `runApp` / `runNotification` handlers;
      // we replicate it here by posting 'init-port' with a MessageChannel port transfer.
      await this.page.evaluate(() => {
        const iframe = document.getElementById('extension-overlay') as HTMLIFrameElement;
        if (iframe?.contentWindow) {
          const channel = new MessageChannel();
          // Store port1 on the page so it isn't GC'd; no listener needed for test purposes.
          (window as any).__extensionChannelPort = channel.port1;
          iframe.contentWindow.postMessage('init-port', '*', [channel.port2]);
        }
      });

      // 5. The username input appearing means React has mounted the Login view.
      //    Use it as the readiness gate rather than the submit button.
      await this.userName.waitFor({ state: 'visible', timeout: 30_000 });
      
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      throw new Error(`Failed to load extension popup iframe: ${message}`);
    }
  }

  async login(email: string, password: string): Promise<void> {
    // Login.jsx renders username + password + submit all in one view.
    // Fill credentials first, then submit — no intermediate navigation click needed.
    await expect(this.userName).toBeVisible();
    await this.userName.fill(email);

    await expect(this.passwordInput).toBeVisible();
    await this.passwordInput.fill(password);

    await expect(this.signInButton).toBeVisible();
    await expect(this.signInButton).toBeEnabled();
    await this.signInButton.click();
  }

  /**
   * Asserts the post-login home page (generate-links view) is fully rendered.*/
  async expectHomePage(): Promise<void> {
    await expect(this.accountDropdown).toBeVisible({ timeout: 30_000 });
    await expect(this.createLinkButton).toBeVisible({ timeout: 30_000 });
    await expect(this.createLinkButton).toBeEnabled();
  }

  /**
   * Polls until the iframe's content Frame is actually attached to the page.
   * expect.poll() returns an assertion, NOT the polled value — so we use a manual loop to get the real Frame reference back.
   */
  private async getPopupFrame(): Promise<Frame> {
    const overlay = this.page.locator(OVERLAY_SELECTOR);
    const deadline = Date.now() + 20_000;

    while (Date.now() < deadline) {
      const handle = await overlay.elementHandle();
      if (handle) {
        const frame = await handle.contentFrame();
        if (frame) return frame;
      }
      await new Promise<void>((r) => setTimeout(r, 250));
    }

    throw new Error('Timed out waiting for Extension iframe content frame to become available');
  }
}