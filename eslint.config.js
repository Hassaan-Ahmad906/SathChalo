const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  { ignores: ['dist/**', '.cache/**', 'test-results/**', 'playwright-report/**', 'supabase/functions/**', 'supabase/tests/**/*.deno.ts'] },
]);
