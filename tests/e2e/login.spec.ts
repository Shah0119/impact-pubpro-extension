import { test } from '../../src/fixtures/extension.fixture';
import { performLogin } from '../helpers/loginHelper';
import merchants from '../data/merchants.json';

const [defaultMerchantUrl] = merchants.merchantUrls;

test.describe('Login', () => {
  test.setTimeout(180_000);

  test('should login and logout successfully', async ({
    extensionLoginPage,
    extensionHomePage,
  }) => {
    await extensionLoginPage.navigateToMerchant(defaultMerchantUrl);
    await performLogin(extensionLoginPage, extensionHomePage);
    await extensionHomePage.logout();
    await extensionLoginPage.expectLoginPage();
  });
});
