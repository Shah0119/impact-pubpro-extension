import path from 'path';

export const EXTENSION_DIST_PATH = path.resolve(__dirname, '../../extension-dist');

const username = process.env.EXTENSION_TEST_USERNAME;
const password = process.env.EXTENSION_TEST_PASSWORD;

if (!username || !password) {
  throw new Error(
    'Missing required environment variables: EXTENSION_TEST_USERNAME and EXTENSION_TEST_PASSWORD. Copy .env.example to .env and fill in your credentials.'
  );
}

export const TEST_CREDENTIALS = { username, password } as const;

export const TEST_ACCOUNT_INDEX = Number(process.env.EXTENSION_TEST_ACCOUNT_INDEX ?? 0);

export const TEST_SHARED_ID = process.env.EXTENSION_TEST_SHARED_ID ?? 'test-automation-001';
