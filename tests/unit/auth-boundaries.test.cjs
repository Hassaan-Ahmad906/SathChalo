const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readPublicSupabaseConfig } = require('../../src/lib/supabase/config.ts');
const { validateNewPassword } = require('../../src/features/auth/passwordPolicy.ts');
const appConfig = require('../../app.config.ts').default;
const publicKey = 'sb_publishable_synthetic_unit_test_only';

test('Expo configuration rejects a secret key before a client build', () => {
  const saved = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  try {
    process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY = 'sb_secret_synthetic_forbidden';
    assert.throws(() => appConfig({ config: { name: 'Synthetic', slug: 'synthetic' } }), /publishable key/);
    process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY = publicKey;
    assert.equal(appConfig({ config: { name: 'Synthetic', slug: 'synthetic' } }).name, 'Synthetic');
  } finally {
    if (saved === undefined) delete process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    else process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY = saved;
  }
});

test('only a public publishable key can configure the client', () => {
  for (const key of [undefined, '', 'sb_secret_synthetic_forbidden', 'synthetic-service-role-jwt']) {
    assert.equal(readPublicSupabaseConfig('https://synthetic.supabase.co', key), null);
  }
  assert.deepEqual(readPublicSupabaseConfig('https://synthetic.supabase.co/', publicKey), { url: 'https://synthetic.supabase.co', publishableKey: publicKey });
});
test('insecure URLs, URL credentials and injected paths are rejected', () => {
  for (const url of ['http://synthetic.supabase.co', 'https://user:password@synthetic.supabase.co', 'https://synthetic.supabase.co/private', 'https://synthetic.supabase.co/?key=forbidden', 'https://synthetic.supabase.co/#secret', 'not-a-url']) {
    assert.equal(readPublicSupabaseConfig(url, publicKey), null);
  }
});
test('new passwords must meet the length policy and match confirmation', () => {
  assert.equal(validateNewPassword('short', 'short').valid, false);
  assert.equal(validateNewPassword('x'.repeat(129), 'x'.repeat(129)).valid, false);
  assert.equal(validateNewPassword('a-synthetic-password', 'different-password').valid, false);
  assert.equal(validateNewPassword('a-synthetic-password', 'a-synthetic-password').valid, true);
  assert.equal(validateNewPassword('a-synthetic-password', 'a-synthetic-password', 'a-synthetic-password').valid, false);
});
