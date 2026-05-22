import { type Frame, type FrameLocator, type Page } from '@playwright/test';

export const OVERLAY_SELECTOR = '#extension-overlay';

export class ExtensionBasePage {
  readonly page: Page;
  readonly extensionId: string;
  readonly popupUrl: string;
  protected readonly frame: FrameLocator;

  constructor(page: Page, extensionId: string, popupUrl: string) {
    this.page = page;
    this.extensionId = extensionId;
    this.popupUrl = popupUrl;
    this.frame = page.frameLocator(OVERLAY_SELECTOR);
  }

  async openPopup(): Promise<void> {
    const currentPageUrl = this.page.url();
    const iframeSrc = `${this.popupUrl}?runid=${this.extensionId}&url=${encodeURIComponent(currentPageUrl)}`;

    await this.page.evaluate((src: string) => {
      let iframe = document.getElementById('extension-overlay') as HTMLIFrameElement | null;
      if (!iframe) {
        iframe = document.createElement('iframe');
        iframe.id = 'extension-overlay';
        document.body.appendChild(iframe);
      }
      iframe.src = src;
      iframe.style.cssText = [
        'position:fixed',
        'top:16px',
        'right:16px',
        'width:420px',
        'height:720px',
        'border:0',
        'background:#fff',
        'z-index:2147483647',
        'box-shadow:0 12px 40px rgba(0,0,0,0.25)',
      ].join(';');
    }, iframeSrc);

    await this.page.locator(OVERLAY_SELECTOR).waitFor({ state: 'visible', timeout: 15_000 });

    const frame = await this._getFrame();
    await frame.waitForLoadState('domcontentloaded', { timeout: 30_000 });

    await this.page.evaluate(() => {
      const iframe = document.getElementById('extension-overlay') as HTMLIFrameElement;
      if (iframe?.contentWindow) {
        const channel = new MessageChannel();
        // Keep port1 alive so it is not garbage-collected.
        (window as any).__extensionChannelPort = channel.port1;
        iframe.contentWindow.postMessage('init-port', '*', [channel.port2]);
      }
    });
  }

  protected async _getFrame(): Promise<Frame> {
    const iframeHandle = await this.page.locator(OVERLAY_SELECTOR).elementHandle();
    const frame = await iframeHandle?.contentFrame();
    if (!frame) {
      throw new Error('Extension popup iframe is not accessible — check the overlay selector.');
    }
    return frame;
  }

  /**
   * Navigate to a merchant URL with three layers of popup defence:
   *  1. Route blocking  — aborts requests to known third-party popup/email-capture scripts
   *     before they load, so no popup can initialise at all.
   *  2. CSS injection   — hides any overlay/modal element that slips through (e.g. first-party
   *     popups) by matching generic class/id patterns immediately after load.
   *  3. Click-dismiss   — tries a broad list of close-button selectors and clicks the first
   *     visible one, covering popups that intercept focus or pointer events.
   *
   * Add new vendor patterns to BLOCKED_POPUP_SCRIPTS or CLOSE_BUTTON_SELECTORS below as
   * merchants change their popup providers.
   */
  async navigateToMerchant(url: string): Promise<void> {
    // ── Layer 1: Block known third-party popup/email-capture script origins ──────────
    const BLOCKED_POPUP_SCRIPTS = [
      // Klaviyo
      '**/a.klaviyo.com/**',
      '**klaviyo.com/onsite/**',
      // Privy
      '**widget.privy.com/**',
      // Drip
      '**tag.getdrip.com/**',
      // Justuno
      '**cdn.justuno.com/**',
      // Wisepops
      '**wisepops.com/**',
      // Omnisend
      '**omnisnippet1.com/**',
      '**omnisend.com/**.js',
      // Mailchimp / Chimpstatic pop-up widget
      '**chimpstatic.com/**',
      // Sleeknote
      '**sleeknote.com/**',
      // OptiMonk
      '**optimonk.com/**',
      // Sumo / Sumo Me
      '**sumo.com/**',
      // Getsitecontrol
      '**getsitecontrol.com/**',
      // Poptin
      '**poptin.com/**',
      // Alia
      '**alia.com/**',
      '**cdn.alia.com/**',
    ];

    for (const pattern of BLOCKED_POPUP_SCRIPTS) {
      // Only register if not already routed to avoid double-registration across test retries.
      await this.page.route(pattern, (route) => route.abort()).catch(() => {});
    }

    await this.page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60_000 });

    // ── Layer 2: Inject CSS to hide first-party or missed popup overlays ─────────────
    await this.page.addStyleTag({
      content: `
        /* Generic overlay / modal / popup patterns */
        [class*="popup"]:not(#extension-overlay),
        [id*="popup"]:not(#extension-overlay),
        [class*="modal"]:not(#extension-overlay),
        [id*="modal"]:not(#extension-overlay),
        [class*="overlay"]:not(#extension-overlay),
        [id*="overlay"]:not(#extension-overlay),
        /* Vendor-specific class patterns */
        [class*="klaviyo"],
        [id*="klaviyo"],
        [class*="privy"],
        [class*="omnisend"],
        [class*="sleeknote"],
        [class*="wisepops"],
        [class*="optimonk"],
        [class*="newsletter"],
        /* Shopify / common e-commerce widgets */
        .shopify-section--popup,
        klaviyo-form,
        /* Alia popup */
        [id^="alia-root"],
        [aria-label="Alia popup"],
        /* Backdrop / scrim elements */
        [class*="backdrop"]:not(#extension-overlay),
        [class*="scrim"]:not(#extension-overlay) {
          display: none !important;
          visibility: hidden !important;
          pointer-events: none !important;
        }
      `,
    }).catch(() => {
      // Non-fatal: page may have strict CSP; layers 1 & 3 still apply.
    });

    // ── Layer 3: Click any visible close / dismiss button ────────────────────────────
    const CLOSE_BUTTON_SELECTORS = [
      '[aria-label*="close" i]',
      '[aria-label*="dismiss" i]',
      '[aria-label*="cerrar" i]',   // Spanish
      '[data-testid*="close"]',
      '[data-action*="close"]',
      'button[class*="close"]',
      'button[id*="close"]',
      '.modal-close',
      '.popup-close',
      '.close-button',
      // Text-based fallbacks
      'button:has-text("No, thanks")',
      'button:has-text("No, gracias")',
      'button:has-text("No thanks")',
      'button:has-text("Dismiss")',
      'button:has-text("Maybe later")',
      'a:has-text("No, gracias")',
      'a:has-text("No, thanks")',
      // Alia popup
      '[aria-label="Close Alia popup"]',
      '[id^="alia-root"] button[aria-label*="close" i]',
      '[id^="alia-root"] button[aria-label*="dismiss" i]',
    ];

    for (const selector of CLOSE_BUTTON_SELECTORS) {
      try {
        const btn = this.page.locator(selector).first();
        if (await btn.isVisible({ timeout: 500 })) {
          await btn.click({ timeout: 2_000 });
          break; // One dismiss is enough; exit after first successful click.
        }
      } catch {
        // Selector not found or not interactable — try next.
      }
    }
  }
}
