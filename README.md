# Extension Automation

End-to-end test suite for the **Impact browser extension**, built with [Playwright](https://playwright.dev/) and TypeScript.

The suite automates the full user journey — login, affiliate link generation (with and without Sub IDs), and logout — by injecting the extension popup as an iframe into live merchant pages.

---

## Table of Contents

- [Prerequisites](#prerequisites)
- [Project Structure](#project-structure)
- [Architecture](#architecture)
- [Configuration](#configuration)
- [Environment Variables](#environment-variables)
- [Merchant Data](#merchant-data)
- [Running Tests](#running-tests)
- [Test Suites](#test-suites)
- [Page Objects](#page-objects)
- [Key Design Decisions](#key-design-decisions)

---

## Prerequisites

| Requirement | Version |
|---|---|
| Node.js | ≥ 20.17 |
| npm | ≥ 10 |
| Chromium (via Playwright) | installed by `npx playwright install` |

Install dependencies:

```bash
npm install
npx playwright install chromium
```

---

## Project Structure

```
extension-automation/
├── extension-dist/          # Unpacked Impact browser extension (loaded by tests)
├── src/
│   ├── config/
│   │   └── constants.ts     # Credentials, shared test values, file paths
│   ├── fixtures/
│   │   └── extension.fixture.ts  # Playwright fixture: launches browser with extension loaded
│   ├── pages/
│   │   └── extension/       # Page Object Model classes for the extension popup
│   │       ├── ExtensionBasePage.ts      # Base class: popup injection, merchant navigation
│   │       ├── ExtensionLoginPage.ts     # Login form interactions
│   │       ├── ExtensionHomePage.ts      # Home screen: account, link creation, SubId
│   │       └── LinkPreferencesPage.ts   # Link Preferences screen (Short / Regular / Wrapped)
│   └── utils/
│       └── linkOutput.ts    # Writes generated tracking links to a CSV file
├── tests/
│   ├── data/
│   │   ├── merchants.example.json   # Template — copy to merchants.json and fill in URLs
│   │   └── merchants.json           # Your merchant URLs (git-ignored, never committed)
│   ├── helpers/
│   │   └── loginHelper.ts   # Shared helper: open popup → login → assert home page
│   ├── global-setup.ts      # Runs once before all tests — clears the CSV output file
│   └── e2e/
│       ├── login.spec.ts                    # Login and logout flow
│       ├── invalidLogin.spec.ts             # Invalid credentials error handling
│       ├── linkGenerationWithoutSubId.spec.ts  # Short/Regular/Wrapped links across all merchants
│       └── linkGenerationWithSubId.spec.ts     # Same, with a Sub ID injected via Advanced panel
├── test-results/
│   └── generated-links.csv  # Auto-generated CSV (git-ignored — output stays local)
├── .env                     # Your credentials (git-ignored, never committed)
├── .env.example             # Credential template — safe to commit
├── .nvmrc                   # Pins Node.js version to 20 LTS
├── eslint.config.mjs        # ESLint config (typescript-eslint + eslint-plugin-playwright)
├── playwright.config.ts
├── tsconfig.json
└── package.json
```

---

## Architecture

### Toolbar Workaround

Chrome's extension toolbar icon cannot be clicked by automation tools. Instead, the suite uses a **iframe injection strategy**:

1. A `<iframe id="extension-overlay">` is injected into the merchant page DOM.
2. Its `src` is set to the extension's `index.html` with required query parameters:
   - `runid=<extensionId>` — tells the background script which extension instance is active.
   - `url=<encodedMerchantUrl>` — tells `LinkGenerationHandler` which merchant page to use.
3. A `MessageChannel` `init-port` message is posted to the iframe so `main.js` can unblock its internal async queue.

### Page Object Model (POM)

All UI interactions are encapsulated in classes under `src/pages/`. Tests never contain raw selectors.

```
ExtensionBasePage        ← shared: openPopup(), navigateToMerchant()
├── ExtensionLoginPage   ← login form, error assertions
├── ExtensionHomePage    ← account selection, SubId, link creation, logout
└── LinkPreferencesPage  ← link type radio selection
```

### Custom Fixture

`src/fixtures/extension.fixture.ts` extends Playwright's `base.extend` to provide three ready-to-use fixtures:

| Fixture | What it provides |
|---|---|
| `extensionContext` | A `BrowserContext` with the extension loaded, plus `extensionId` and `popupUrl` resolved from the service worker |
| `extensionLoginPage` | An `ExtensionLoginPage` instance wired to the context |
| `extensionHomePage` | An `ExtensionHomePage` instance wired to the context |

Each test run gets a **fresh temporary user data directory** (via `fs.mkdtempSync`) that is deleted on teardown, preventing session leakage between runs.

---

## Configuration

Key settings in `playwright.config.ts`:

| Setting | Value | Reason |
|---|---|---|
| `headless` | `false` | Chrome extensions are not supported in headless mode |
| `workers` | `1` | Tests run serially to avoid port/profile conflicts |
| `fullyParallel` | `false` | Same reason as above |
| `timeout` | `120 000 ms` | Extension popups and merchant page loads are slow |
| `channel` | `chromium` | Required for sideloading unpacked extensions |
| `trace` | `retain-on-failure` | Playwright traces saved automatically on failure |

> **Note:** `--disable-background-networking` is intentionally **not** used — it blocks the extension's service worker `fetch()` calls and causes an infinite login spinner.

---

## Environment Variables

Credentials are loaded from a `.env` file at the project root. **This file is git-ignored and must never be committed.**

### Setup

1. Copy the example template:
   ```bash
   cp .env.example .env
   ```
2. Fill in your credentials in `.env`:
   ```env
   EXTENSION_TEST_USERNAME=you@example.com
   EXTENSION_TEST_PASSWORD=yourpassword
   ```

> **Note:** Tests will throw an error immediately if either variable is missing or empty — there are no hardcoded fallback values.

### Variables

| Variable | Required | Description |
|---|---|---|
| `EXTENSION_TEST_USERNAME` | Yes | Impact account username |
| `EXTENSION_TEST_PASSWORD` | Yes | Impact account password |
| `EXTENSION_TEST_ACCOUNT_INDEX` | No | Account dropdown index to select (0-based, defaults to `0`) |
| `EXTENSION_TEST_SHARED_ID` | No | Sub ID value used in SubId link generation tests (defaults to `test-automation-001`) |

---

## Merchant Data

The list of merchant URLs to test against lives in `tests/data/merchants.json`. **This file is git-ignored** so each developer controls their own set of URLs.

### Setup

1. Copy the example template:
   ```bash
   cp tests/data/merchants.example.json tests/data/merchants.json
   ```
2. Fill in your merchant URLs:
   ```json
   {
     "merchantUrls": [
       "https://your-merchant-url.com/",
       "https://another-merchant-url.com/"
     ]
   }
   ```

All link-generation tests loop over every URL in this file automatically — add or remove entries here to change test coverage without touching any test code.

---

## Running Tests

```bash
# Run all tests
npm test

# Run in headed mode (browser window visible)
npm run test:headed

# Run only the chrome-extension project
npm run test:extension

# Open the interactive Playwright UI
npm run test:ui

# View the last HTML report
npm run report

# Type-check without running tests
npm run check:types
```

---

## Test Suites

### `e2e/login.spec.ts`
Verifies the full authentication round-trip.

| Test | Description |
|---|---|
| should login and logout successfully | Login → assert home page → logout → assert login page returns |

### `e2e/invalidLogin.spec.ts`
Validates error handling for bad credentials.

| Test | Description |
|---|---|
| should show error message on invalid credentials | Submits wrong username/password → asserts error banner → asserts user stays on login page |

### `e2e/linkGenerationWithoutSubId.spec.ts`
Generates Short, Regular, and Wrapped tracking links across every merchant URL in `tests/data/merchants.json`, without a Sub ID.

| Test (per merchant URL) | Description |
|---|---|
| should generate Short, Regular and Wrapped links without SubId | Login → cycle through all 3 link preferences → create & copy each link → append to CSV → logout |

### `e2e/linkGenerationWithSubId.spec.ts`
Same as above but opens the Advanced panel and fills in a Sub ID before generating each link.

| Test (per merchant URL) | Description |
|---|---|
| should generate Short, Regular and Wrapped links with SubId | Login → cycle through all 3 preferences → open Advanced → fill Sub ID → create & copy each link → append to CSV → logout |

Generated links are saved to `test-results/generated-links.csv` (git-ignored) with columns: `timestamp`, `source_url`, `tracking_url`, `account_index`, `link_type`. The file is cleared automatically before each full test run via `tests/global-setup.ts`.

---

## Page Objects

### `ExtensionBasePage`
Base class inherited by all popup page objects.

| Method | Description |
|---|---|
| `openPopup()` | Injects the extension iframe into the current page and sends the `init-port` handshake |
| `navigateToMerchant(url)` | Navigates to a merchant URL with three layers of popup suppression: route blocking, CSS injection, and click-dismiss |

### `ExtensionLoginPage`
| Method | Description |
|---|---|
| `expectLoginPage()` | Asserts username input and sign-in button are visible |
| `login(email, password)` | Fills credentials and clicks sign in |
| `expectLoginError(text?)` | Asserts the error banner is visible |

### `ExtensionHomePage`
| Method | Description |
|---|---|
| `expectHomePage()` | Asserts account dropdown and Create Link button are visible |
| `selectAccount(index?)` | Opens the account dropdown and selects by index |
| `selectProgramIfRequired()` | Selects the first program if the dropdown is present and Create Link is still disabled |
| `selectMediaPropertyIfRequired()` | Selects the first media property if the field is present and Create Link is still disabled |
| `openAdvancedPanel()` | Clicks the Advanced button to expand the Sub ID / Landing Page panel |
| `fillSubId(value)` | Fills the Sub ID input inside the Advanced panel |
| `fillFirstAvailableSubId(value)` | Fills the Sub ID field — handles both `Shared ID` (impact-network) and `Custom` Sub ID (other networks) |
| `openLinkPreferences()` | Opens the Link Preferences screen and returns a `LinkPreferencesPage` |
| `getGeneratedLinkValue()` | Waits for the generated link input to be populated and returns the URL |
| `copyGeneratedLink()` | Clicks the Copy button on the result card |
| `closeCard()` | Closes the result card and waits for it to disappear |
| `logout()` | Opens the options menu and clicks Sign Out |

### `LinkPreferencesPage`
| Method | Description |
|---|---|
| `expectLinkPreferencesPage()` | Asserts all three radio buttons are visible |
| `selectPreference(preference)` | Selects Short, Regular, or Wrapped link type |
| `getSelectedPreference()` | Returns the currently selected `LinkPreference` enum value |
| `goBack()` | Clicks the back button and waits for the home page to return |
