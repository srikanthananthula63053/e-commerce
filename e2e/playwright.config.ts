import { defineConfig, devices } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SERVER_PORT, CLIENT_PORT, CLIENT_URL } from './env';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..');

export default defineConfig({
  testDir: './tests',
  // Tests share one Postgres database and, within a file, sometimes one seeded product's
  // stock — running serially trades speed for the reliability the E2E suite exists to
  // provide. Each test still gets its own throwaway user (see fixtures/authed.ts).
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  forbidOnly: Boolean(process.env.CI),
  globalSetup: './global-setup.ts',
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  timeout: 30_000,
  use: {
    baseURL: CLIENT_URL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      command: 'npm run dev -w server',
      cwd: REPO_ROOT,
      port: SERVER_PORT,
      // Points the server's `import 'dotenv/config'` at .env.e2e instead of .env —
      // a dotenv-native mechanism (DOTENV_CONFIG_PATH), no source changes needed.
      env: { DOTENV_CONFIG_PATH: '.env.e2e' },
      reuseExistingServer: !process.env.CI,
      timeout: 60_000,
      stdout: 'pipe',
      stderr: 'pipe',
    },
    {
      command: `npm run dev -w client -- --mode e2e --port ${CLIENT_PORT}`,
      cwd: REPO_ROOT,
      port: CLIENT_PORT,
      reuseExistingServer: !process.env.CI,
      timeout: 60_000,
      stdout: 'pipe',
      stderr: 'pipe',
    },
  ],
});
