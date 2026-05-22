import type { ExtensionLoginPage } from '../../src/pages/extension/ExtensionLoginPage';
import type { ExtensionHomePage } from '../../src/pages/extension/ExtensionHomePage';
import { TEST_CREDENTIALS } from '../../src/config/constants';

export async function performLogin(
  extensionLoginPage: ExtensionLoginPage,
  extensionHomePage: ExtensionHomePage,
): Promise<void> {
  await extensionLoginPage.openPopup();
  await extensionLoginPage.expectLoginPage();
  await extensionLoginPage.login(TEST_CREDENTIALS.username, TEST_CREDENTIALS.password);
  await extensionHomePage.expectHomePage();
}
