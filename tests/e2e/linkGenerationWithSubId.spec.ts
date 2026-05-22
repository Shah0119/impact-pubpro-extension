import { test, expect } from '../../src/fixtures/extension.fixture';
import { TEST_ACCOUNT_INDEX, TEST_SHARED_ID } from '../../src/config/constants';
import { appendGeneratedLink, GENERATED_LINKS_FILE } from '../../src/utils/linkOutput';
import { performLogin } from '../helpers/loginHelper';
import { LinkPreference } from '../../src/pages/extension/LinkPreferencesPage';
import merchants from '../data/merchants.json';

const PREFERENCES = [LinkPreference.Short, LinkPreference.Regular, LinkPreference.Wrapped];

test.describe('linkGenerationWithSubId', () => {
  test.setTimeout(600_000);

  for (const merchantUrl of merchants.merchantUrls) {
    test(`should generate Short, Regular and Wrapped links with SubId on ${merchantUrl}`, async ({
      extensionLoginPage,
      extensionHomePage,
    }) => {
      await extensionLoginPage.navigateToMerchant(merchantUrl);
      await performLogin(extensionLoginPage, extensionHomePage);

      for (const preference of PREFERENCES) {
        const linkPrefsPage = await extensionHomePage.openLinkPreferences();
        await linkPrefsPage.selectPreference(preference);
        await linkPrefsPage.goBack();

        await extensionHomePage.selectAccount(TEST_ACCOUNT_INDEX);
        await extensionHomePage.selectProgramIfRequired();
        await extensionHomePage.selectMediaPropertyIfRequired();

        await extensionHomePage.openAdvancedPanel();
        await extensionHomePage.fillSubId(TEST_SHARED_ID);

        await expect(extensionHomePage.createLinkButton).toBeEnabled({ timeout: 15_000 });
        await extensionHomePage.createLinkButton.click();

        const trackingUrl = await extensionHomePage.getGeneratedLinkValue();
        await extensionHomePage.copyGeneratedLink();

        appendGeneratedLink(merchantUrl, trackingUrl, TEST_ACCOUNT_INDEX, preference);
        console.log(`[${preference}] ${merchantUrl} → ${trackingUrl}`);

        await extensionHomePage.closeCard();
      }

      console.log(`Output file → ${GENERATED_LINKS_FILE}`);
      await extensionHomePage.logout();
      await extensionLoginPage.expectLoginPage();
    });
  }
});

