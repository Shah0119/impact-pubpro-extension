import { expect, type Locator, type Page } from '@playwright/test';
import { ExtensionBasePage } from './ExtensionBasePage';
import { LinkPreferencesPage } from './LinkPreferencesPage';

export class ExtensionHomePage extends ExtensionBasePage {
  readonly accountDropdown: Locator;
  readonly createLinkButton: Locator;
  private readonly optionsButton: Locator;
  private readonly signOutEntry: Locator;
  private readonly usernameInput: Locator;
  private readonly generatedLinkInput: Locator;
  private readonly copyLinkButton: Locator;
  private readonly closeCardButton: Locator;

  constructor(page: Page, extensionId: string, popupUrl: string) {
    super(page, extensionId, popupUrl);
    this.accountDropdown = this.frame.locator('#impact-account-dropdown');
    this.createLinkButton = this.frame.locator('#impact-ext-partner-create-link-btn');
    this.optionsButton = this.frame.locator('#impact-ext-appbar-options');
    this.signOutEntry = this.frame.locator('p.regular-text', { hasText: 'Sign Out' });
    this.usernameInput = this.frame.locator('#impact-username');
    this.generatedLinkInput = this.frame.locator('#impact-generated-tracking-link');
    this.copyLinkButton = this.frame.locator('#impact-ext-copy-link');
    this.closeCardButton = this.frame.locator('#impact-ext-close-card');
  }

  async selectAccount(index = 0): Promise<void> {
    await expect(this.accountDropdown).toBeVisible({ timeout: 15_000 });
    await this.accountDropdown.click();

    const accountEntry = this.frame.locator(`#impact-account-select-${index}`);
    await expect(accountEntry).toBeVisible({ timeout: 10_000 });
    await accountEntry.click();

    await expect(this.createLinkButton).toBeVisible({ timeout: 30_000 });
  }

  async expectHomePage(): Promise<void> {
    const retryButton = this.frame.locator('button', { hasText: 'Retry' });

    // If the extension shows a backend error screen, click Retry up to 3 times.
    for (let attempt = 0; attempt < 3; attempt++) {
      const result = await Promise.race([
        this.accountDropdown.waitFor({ state: 'visible', timeout: 20_000 }).then(() => 'home'),
        retryButton.waitFor({ state: 'visible', timeout: 20_000 }).then(() => 'error'),
      ]).catch(() => 'timeout');

      if (result === 'home') break;
      if (result === 'error') {
        await retryButton.click();
        continue;
      }
      // timeout — fall through to final assertion for a meaningful error
    }

    await expect(this.accountDropdown).toBeVisible({ timeout: 30_000 });
    await expect(this.createLinkButton).toBeVisible({ timeout: 30_000 });
  }

  async selectProgramIfRequired(): Promise<void> {
    const programLabel = this.frame.locator('p.secondary-field-label', {
      hasText: 'Program',
    });

    // Skip if Create Link is already enabled — no program selection needed.
    if (await this.createLinkButton.isEnabled().catch(() => false)) {
      return;
    }

    try {
      await expect(programLabel).toBeVisible({ timeout: 8_000 });
    } catch {
      return;
    }

    const trigger = programLabel.locator('..').locator('button[type="button"]');
    await expect(trigger).toBeVisible({ timeout: 5_000 });
    await trigger.click();

    const firstOption = this.frame.locator('[role="option"]').first();
    await expect(firstOption).toBeVisible({ timeout: 5_000 });
    await firstOption.click();

    await expect(this.createLinkButton).toBeVisible({ timeout: 30_000 });
  }

  async selectMediaPropertyIfRequired(): Promise<void> {
    const mediaPropertyLabel = this.frame.locator('p.secondary-field-label', {
      hasText: 'Media Property',
    });

    // Skip if Create Link is already enabled — no media property selection needed.
    if (await this.createLinkButton.isEnabled().catch(() => false)) {
      return;
    }

    try {
      await expect(mediaPropertyLabel).toBeVisible({ timeout: 8_000 });
    } catch {
      return;
    }

    const trigger = mediaPropertyLabel
      .locator('..')
      .locator('button[type="button"]');
    await expect(trigger).toBeVisible({ timeout: 5_000 });
    // Use force:true to bypass any merchant page overlay that may intercept pointer events
    // (e.g. Alia, Privy popups that appear after initial page load).
    await trigger.click({ force: true });

    const firstOption = this.frame.locator('[role="option"]').first();
    await expect(firstOption).toBeVisible({ timeout: 5_000 });
    await firstOption.click();

    await expect(this.createLinkButton).toBeEnabled({ timeout: 10_000 });
  }

  async fillFirstAvailableSubId(value: string): Promise<void> {
    const sharedIdLabel = this.frame.locator('p.secondary-field-label', {
      hasText: 'Shared ID',
    });
    if (await sharedIdLabel.isVisible().catch(() => false)) {
      const input = sharedIdLabel.locator('..').locator('input');
      if (await input.isVisible().catch(() => false)) {
        await input.fill(value);
        return;
      }
    }

    // Ensure "Custom" SubId type is selected for non-impact programs.
    const typeSelector = this.frame.locator('.subIdsSelectHolder button[type="button"]');
    if (await typeSelector.isVisible().catch(() => false)) {
      const typeText = (await typeSelector.textContent().catch(() => '')) ?? '';
      if (typeText.toLowerCase().includes('default')) {
        await typeSelector.click();
        const customOption = this.frame.locator('[role="option"]', { hasText: /custom/i });
        if (await customOption.isVisible({ timeout: 3_000 }).catch(() => false)) {
          await customOption.click();
        }
      }

      // After switching to custom, an input may appear directly inside the holder.
      const subIdHolderInput = this.frame.locator('.subIdsSelectHolder input');
      if (await subIdHolderInput.isVisible({ timeout: 2_000 }).catch(() => false)) {
        await subIdHolderInput.fill(value);
        return;
      }
    }

    const excludedLabels = ['Program', 'Media Property', 'Landing Page', 'Shared ID'];
    const allLabels = this.frame.locator('p.secondary-field-label');
    const labelCount = await allLabels.count();

    for (let i = 0; i < labelCount; i++) {
      const label = allLabels.nth(i);
      if (!(await label.isVisible().catch(() => false))) continue;

      const text = (await label.textContent().catch(() => '')) ?? '';
      if (excludedLabels.some(exc => text.includes(exc))) continue;

      const parent = label.locator('..');

      const textInput = parent.locator('input');
      if (await textInput.isVisible().catch(() => false)) {
        await textInput.fill(value);
        return;
      }

      const selectBtn = parent.locator('button[type="button"]');
      if (await selectBtn.isVisible().catch(() => false)) {
        await selectBtn.click();
        const firstOption = this.frame.locator('[role="option"]').first();
        if (await firstOption.isVisible({ timeout: 3_000 }).catch(() => false)) {
          await firstOption.click();
          return;
        }
        // Dropdown opened but no options — close it and try the next label.
        await selectBtn.click().catch(() => undefined);
      }

      // No input or button found for this label — continue to the next one.
    }
  }

  async openLinkPreferences(): Promise<LinkPreferencesPage> {
    await this.optionsButton.click();
    const linkPrefsEntry = this.frame.locator('p.regular-text', { hasText: 'Link Preferences' });
    await expect(linkPrefsEntry).toBeVisible({ timeout: 10_000 });
    await linkPrefsEntry.click();

    const linkPrefsPage = new LinkPreferencesPage(
      this.page,
      this.extensionId,
      this.popupUrl,
    );
    await linkPrefsPage.expectLinkPreferencesPage();
    return linkPrefsPage;
  }

  async openAdvancedPanel(): Promise<void> {
    const advancedButton = this.frame.locator('#impact-ext-customize');
    await expect(advancedButton).toBeVisible({ timeout: 10_000 });
    await advancedButton.click();
  }

  async fillSubId(value: string): Promise<void> {
    const subIdLabel = this.frame.locator('p.secondary-field-label', {
      hasText: 'Sub ID',
    });
    await expect(subIdLabel).toBeVisible({ timeout: 10_000 });
    const input = subIdLabel.locator('..').locator('input');
    await expect(input).toBeVisible({ timeout: 5_000 });
    await input.fill(value);
  }

  async getGeneratedLinkValue(): Promise<string> {
    await expect(this.generatedLinkInput).toBeVisible({ timeout: 30_000 });
    await expect(this.generatedLinkInput).not.toHaveValue('', { timeout: 15_000 });
    const raw = await this.generatedLinkInput.inputValue();
    return raw.startsWith('http') ? raw : `https://${raw}`;
  }

  async copyGeneratedLink(): Promise<void> {
    await expect(this.copyLinkButton).toBeVisible({ timeout: 10_000 });
    await this.copyLinkButton.click();
  }

  async closeCard(): Promise<void> {
    await expect(this.closeCardButton).toBeVisible({ timeout: 10_000 });
    await this.closeCardButton.click();
    await expect(this.closeCardButton).not.toBeVisible({ timeout: 5_000 });
  }

  async logout(): Promise<void> {
    await this.optionsButton.click();
    await expect(this.signOutEntry).toBeVisible({ timeout: 10_000 });
    await this.signOutEntry.click();
    await expect(this.usernameInput).toBeVisible({ timeout: 30_000 });
  }
}
