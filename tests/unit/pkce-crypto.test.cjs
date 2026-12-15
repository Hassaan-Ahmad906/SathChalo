const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { webcrypto, createHash } = require('node:crypto');
const ts = require('typescript');
const api = {};
new Function('exports', ts.transpileModule(readFileSync('src/lib/supabase/pkceCrypto.ts', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText)(api);
const native = { random: value => webcrypto.getRandomValues(value), sha256: value => webcrypto.subtle.digest('SHA-256', value) };

test('Hermes-like runtime produces a real SDK S256 PKCE request with a secure stored verifier', async () => {
  const target = {};
  api.installPkceCrypto(target, native);
  const saved = Object.getOwnPropertyDescriptor(globalThis, 'crypto');
  Object.defineProperty(globalThis, 'crypto', { configurable: true, value: target.crypto });
  try {
    const { createClient } = require('@supabase/supabase-js');
    const values = new Map();
    const client = createClient('https://synthetic.supabase.co', 'synthetic-public-key', { auth: {
      flowType: 'pkce', autoRefreshToken: false, detectSessionInUrl: false,
      storage: { getItem: k => values.get(k) ?? null, setItem: (k,v) => values.set(k,v), removeItem: k => values.delete(k) },
    } });
    const result = await client.auth.signInWithOAuth({ provider: 'google', options: { skipBrowserRedirect: true, redirectTo: 'sathchalo://auth/callback' } });
    assert.equal(result.error, null);
    const url = new URL(result.data.url);
    assert.equal(url.searchParams.get('code_challenge_method'), 's256');
    const verifier = JSON.parse([...values.entries()].find(([key]) => key.endsWith('-code-verifier') && !key.includes('-flows-'))[1]);
    assert.equal(url.searchParams.get('code_challenge'), createHash('sha256').update(verifier).digest('base64url'));
  } finally { if (saved) Object.defineProperty(globalThis, 'crypto', saved); else delete globalThis.crypto; }
});

test('existing browser crypto is retained; unsupported digest fails closed', async () => {
  const target = { crypto: webcrypto };
  api.installPkceCrypto(target, native);
  assert.equal(target.crypto, webcrypto);
  const empty = {};
  api.installPkceCrypto(empty, native);
  await assert.rejects(empty.crypto.subtle.digest('MD5', new Uint8Array()), /Unsupported/);
});
