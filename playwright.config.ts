import { defineConfig } from '@playwright/test';

const port = Number(process.env.SATHCHALO_TEST_PORT ?? 8091);
if (!Number.isInteger(port) || port < 1024 || port > 65535) throw new Error('Invalid UI test port.');
const baseURL = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: './tests/ui',
  outputDir: './test-results/ui',
  testIgnore: [...(process.env.SATHCHALO_UI_STATIC === '1' ? ['**/call-review.spec.ts'] : []), '**/activity-alerts.spec.ts', '**/mobile-polish.spec.ts', '**/configured-auth.spec.ts', '**/support.spec.ts', '**/profile-onboarding.spec.ts', '**/verification-flow.spec.ts', '**/staff-access.spec.ts', '**/staff-review.spec.ts', '**/portal.spec.ts', '**/driver-application.spec.ts', '**/driver-review.spec.ts', '**/rides.spec.ts', '**/chat.spec.ts', '**/notifications.spec.ts', '**/calls.spec.ts', '**/feedback.spec.ts', '**/staff-workflows.spec.ts', '**/staff-operations.spec.ts'],
  fullyParallel: false,
  workers: 1,
  timeout: 30_000,
  expect: { timeout: 10_000 },
  use: {
    baseURL,
    viewport: { width: 393, height: 852 },
    browserName: 'chromium',
    channel: 'chrome',
    headless: true,
    trace: 'retain-on-failure',
  },
  webServer: {
    command: process.env.SATHCHALO_UI_STATIC === '1' ? `node scripts/serve-ui-export.mjs --port=${port}` : `npm run web -- --port ${port} --max-workers 1`,
    url: baseURL,
    reuseExistingServer: false,
    timeout: process.env.SATHCHALO_UI_STATIC === '1' ? 900_000 : 180_000,
    env: { CI: '1', EXPO_NO_TELEMETRY: '1', EXPO_NO_DOTENV: '1', EXPO_PUBLIC_SUPABASE_URL: '', EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: '' },
  },
});
