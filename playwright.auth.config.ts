import base from './playwright.config';

const server = Array.isArray(base.webServer) ? base.webServer[0] : base.webServer;
export default {
  ...base,
  testMatch: ['**/activity-alerts.spec.ts', '**/mobile-polish.spec.ts', '**/configured-auth.spec.ts', '**/support.spec.ts', '**/profile-onboarding.spec.ts', '**/verification-flow.spec.ts', '**/staff-access.spec.ts', '**/staff-review.spec.ts', '**/portal.spec.ts', '**/driver-application.spec.ts', '**/driver-review.spec.ts', '**/rides.spec.ts', '**/chat.spec.ts', '**/notifications.spec.ts', '**/calls.spec.ts', '**/feedback.spec.ts', '**/staff-workflows.spec.ts', '**/staff-operations.spec.ts'],
  outputDir: './test-results/auth',
  testIgnore: [],
  // Support exercises signed-in student contacts and MFA staff publication.
  use: { ...base.use, baseURL: 'http://127.0.0.1:8092' },
  webServer: {
    ...server,
    command: process.env.SATHCHALO_UI_STATIC === '1' ? 'node scripts/serve-ui-export.mjs --configured --port=8092' : 'npm run web -- --port 8092 --max-workers 1',
    url: 'http://127.0.0.1:8092',
    env: {
      ...server?.env,
      EXPO_PUBLIC_SUPABASE_URL: 'https://sathchalo-browser-test.supabase.co',
      EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_synthetic_browser_tests_only',
    },
  },
};
