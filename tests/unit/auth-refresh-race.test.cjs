const assert = require('node:assert/strict');
const { test } = require('node:test');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const ts = require('typescript');
const sdk = require('@supabase/supabase-js');
function load(file, imports) {
  const api = {};
  new Function('exports', 'require', ts.transpileModule(readFileSync(resolve(__dirname, file), 'utf8'),
    { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText)(api, name => {
      assert.ok(Object.hasOwn(imports, name)); return imports[name];
    });
  return api;
}
const config = load('../../src/lib/supabase/config.ts', {});
const id = '00000000-0000-4000-8000-000000000123';
const user = { id, aud: 'authenticated', role: 'authenticated', email: 'synthetic@example.test', created_at: '2026-01-01T00:00:00Z' };
function session(sequence) {
  const exp = Math.floor(Date.now() / 1000) + 3600;
  const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url');
  return { access_token: [encode({ alg: 'HS256', typ: 'JWT' }), encode({ sub: id, exp, iat: exp - 3600 }), 'synthetic-signature'].join('.'),
    refresh_token: 'synthetic-refresh-' + sequence, expires_in: 3600, expires_at: exp, token_type: 'bearer', user };
}
const response = value => new Response(JSON.stringify(value), { headers: { 'content-type': 'application/json' } });
const deferred = () => { let resolve; const promise = new Promise(done => { resolve = done; }); return { promise, resolve }; };
async function fixture(run, transient = false) {
  const original = globalThis.fetch, oldUrl = process.env.EXPO_PUBLIC_SUPABASE_URL, oldKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const stored = new Map(), started = deferred(), release = deferred(); let refreshes = 0, client;
  process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://synthetic.supabase.co';
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_synthetic_fixture_only';
  globalThis.fetch = async input => {
    const url = new URL(String(input)); assert.equal(url.hostname, 'synthetic.supabase.co');
    if (url.pathname.endsWith('/token') && url.searchParams.get('grant_type') === 'password') return response(session(1));
    if (url.pathname.endsWith('/token') && url.searchParams.get('grant_type') === 'refresh_token') { refreshes++; started.resolve(); await release.promise; return response(session(2)); }
    if (url.pathname.endsWith('/logout')) return new Response(null, { status: 204 });
    throw new Error('Unexpected synthetic auth request');
  };
  try {
    const api = load('../../src/lib/supabase/client.ts', {
      'react-native-url-polyfill/auto': {}, './nativePkceCrypto': {}, '@supabase/supabase-js': sdk, './config': config,
      'react-native': { Platform: { OS: 'android' } },
      'expo-secure-store': { getItemAsync: async key => stored.get(key) ?? null, setItemAsync: async (key, value) => { stored.set(key, value); }, deleteItemAsync: async key => { stored.delete(key); } },
    });
    client = api.createAppAuthClient({ transient }); assert.ok(client);
    assert.equal((await client.auth.signInWithPassword({ email: user.email, password: 'synthetic-test-password' })).error, null);
    await run({ client, stored, started, release, refreshes: () => refreshes });
  } finally {
    release.resolve(); await client?.auth.dispose(); globalThis.fetch = original;
    if (oldUrl === undefined) delete process.env.EXPO_PUBLIC_SUPABASE_URL; else process.env.EXPO_PUBLIC_SUPABASE_URL = oldUrl;
    if (oldKey === undefined) delete process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY; else process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY = oldKey;
  }
}
test('transient recovery client never persists session tokens in native SecureStore',()=>fixture(async({stored,client})=>{
  assert.equal(stored.size,0);
  assert.ok((await client.auth.getSession()).data.session);
  await client.auth.signOut({scope:'local'});
  assert.equal(stored.size,0);
},true));
test('local sign-out completes during a pending refresh and late rotation cannot restore the account', () => fixture(async ({ client, started, release }) => {
  const refresh = client.auth.refreshSession(); await started.promise;
  const logout = client.auth.signOut({ scope: 'local' });
  let timer; const completed = await Promise.race([logout.then(() => true), new Promise(done => { timer = setTimeout(() => done(false), 200); })]);
  clearTimeout(timer); release.resolve(); await Promise.all([refresh, logout]);
  assert.equal(completed, true, 'A pending token refresh must not hold local sign-out behind its network response');
  assert.equal((await client.auth.getSession()).data.session, null);
}));
test('parallel explicit refreshes share one request and return the same rotated session', () => fixture(async ({ client, started, release, refreshes }) => {
  const first = client.auth.refreshSession(), second = client.auth.refreshSession(); await started.promise; release.resolve();
  const results = await Promise.all([first, second]); assert.ok(results.every(r => !r.error));
  assert.equal(refreshes(), 1); assert.equal(results[0].data.session.refresh_token, results[1].data.session.refresh_token);
}));
