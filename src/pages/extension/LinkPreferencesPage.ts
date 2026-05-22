import { expect, type Locator, type Page } from '@playwright/test';
import { ExtensionBasePage } from './ExtensionBasePage';

export enum LinkPreference {
  Short = 'SHORT',
  Regular = 'REGULAR',
  Wrapped = 'ON',
}

export class LinkPreferencesPage extends ExtensionBasePage {
  readonly heading: Locator;
  readonly shortRadio: Locator;
  readonly regularRadio: Locator;
  readonly wrappedRadio: Locator;
  readonly backButton: Locator;

  constructor(page: Page, extensionId: string, popupUrl: string) {
    super(page, extensionId, popupUrl);
    this.heading = this.frame.locator('p.field-label', { hasText: 'Link Preferences' });
    this.shortRadio = this.frame.locator('input[name="linkPreferences"][value="SHORT"]');
    this.regularRadio = this.frame.locator('input[name="linkPreferences"][value="REGULAR"]');
    this.wrappedRadio = this.frame.locator('input[name="linkPreferences"][value="ON"]');
    this.backButton = this.frame
      .locator('p.field-label', { hasText: 'Link Preferences' })
      .locator('..')
      .locator('button');
  }

  async expectLinkPreferencesPage(): Promise<void> {
    await expect(this.shortRadio).toBeVisible({ timeout: 15_000 });
    await expect(this.regularRadio).toBeVisible({ timeout: 5_000 });
    await expect(this.wrappedRadio).toBeVisible({ timeout: 5_000 });
  }

  async selectPreference(preference: LinkPreference): Promise<void> {
    const radioMap: Record<LinkPreference, Locator> = {
      [LinkPreference.Short]: this.shortRadio,
      [LinkPreference.Regular]: this.regularRadio,
      [LinkPreference.Wrapped]: this.wrappedRadio,
    };
    const radio = radioMap[preference];
    await expect(radio).toBeVisible({ timeout: 10_000 });
    await radio.click();
  }

  async getSelectedPreference(): Promise<LinkPreference | null> {
    const entries: [Locator, LinkPreference][] = [
      [this.shortRadio, LinkPreference.Short],
      [this.regularRadio, LinkPreference.Regular],
      [this.wrappedRadio, LinkPreference.Wrapped],
    ];
    for (const [locator, preference] of entries) {
      if (await locator.isChecked().catch(() => false)) {
        return preference;
      }
    }
    return null;
  }

  async goBack(): Promise<void> {
    await expect(this.backButton).toBeVisible({ timeout: 5_000 });
    await this.backButton.click();
    await expect(
      this.frame.locator('#impact-ext-partner-create-link-btn'),
    ).toBeVisible({ timeout: 15_000 });
  }
}
