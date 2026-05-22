import { test } from '../../src/fixtures/extension.fixture';
import merchants from '../data/merchants.json';

const [defaultMerchantUrl] = merchants.merchantUrls;

test.describe('invalidLogin', () => {
  test.setTimeout(60_000);

  test('should show error message on invalid credentials', async ({
    extensionLoginPage,
  }) => {
    // Navigate to a merchant page so the extension popup can be opened
    await extensionLoginPage.navigateToMerchant(defaultMerchantUrl);

    // Open the extension popup
    await extensionLoginPage.openPopup();

    // Confirm the login form is displayed
    await extensionLoginPage.expectLoginPage();

    // Attempt login with invalid credentials
    await extensionLoginPage.login('invalid.user@test.com', 'wrongPassword123!');

    // Assert the error alert is visible with the expected message
    await extensionLoginPage.expectLoginError(
      'Invalid username or password. Try again.',
    );

    // Assert the user is still on the login screen (not navigated away)
    await extensionLoginPage.expectLoginPage();
  });
});
