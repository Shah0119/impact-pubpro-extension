import { expect, type Locator, type Page } from '@playwright/test';
import { ExtensionBasePage } from './ExtensionBasePage';

export class ExtensionLoginPage extends ExtensionBasePage {
  readonly usernameInput: Locator;
  readonly passwordInput: Locator;
  readonly signInButton: Locator;
  readonly errorAlert: Locator;

  constructor(page: Page, extensionId: string, popupUrl: string) {
    super(page, extensionId, popupUrl);
    this.usernameInput = this.frame.locator('#impact-username');
    this.passwordInput = this.frame.locator('#impact-password');
    this.signInButton = this.frame.locator('#impact-signin-button');
    this.errorAlert = this.frame.locator('span', {
      hasText: 'Invalid username or password. Try again.',
    });
  }

  async expectLoginPage(): Promise<void> {
    await expect(this.usernameInput).toBeVisible({ timeout: 30_000 });
    await expect(this.signInButton).toBeVisible({ timeout: 30_000 });
  }

  async login(email: string, password: string): Promise<void> {
    await expect(this.usernameInput).toBeVisible();
    await this.usernameInput.fill(email);

    await expect(this.passwordInput).toBeVisible();
    await this.passwordInput.fill(password);

    await expect(this.signInButton).toBeVisible();
    await expect(this.signInButton).toBeEnabled();
    await this.signInButton.click();
  }

  async expectLoginError(
    expectedText = 'Invalid username or password. Try again.',
  ): Promise<void> {
    await expect(
      this.frame.locator('span', { hasText: expectedText }),
    ).toBeVisible({ timeout: 15_000 });
  }
}
