const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const ts = require('typescript');
function compile(file, dependencies = {}) {
  const result = {}; new Function('exports', 'require', ts.transpileModule(readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText)(result, name => dependencies[name]); return result;
}
const google = compile('src/features/auth/googleOAuth.ts');
const api = compile('src/features/auth/emailSignup.ts', { './googleOAuth': google });
const email = 'student@synthetic.edu.pk', pass = 'synthetic-long-password';
function fixture({ enabled = true, immediateSession = false, verified = true, returnedEmail = email } = {}) {
  const calls = { signup: 0, verify: 0, logout: 0, resend: 0 };
  const client = { rpc: async () => ({ data: { enabled, emailSuffix: '.edu.pk' } }), auth: {
    signUp: async input => { calls.signup++; assert.deepEqual(input, { email, password: pass }); return { data: { session: immediateSession ? {} : null } }; },
    verifyOtp: async input => { calls.verify++; assert.deepEqual(input, { email, token: '123456', type: 'email' }); return { data: { session: {}, user: { id: 'synthetic', email: returnedEmail, email_confirmed_at: verified ? '2026-12-17' : null } } }; },
    signOut: async () => { calls.logout++; }, resend: async input => { calls.resend++; assert.deepEqual(input, { type: 'signup', email }); return {}; },
  } };
  return { client, calls };
}
test('email suffix, password and server gate reject signup before sending or creating a session', async () => {
  const f = fixture();
  for (const address of ['a@gmail.com', 'a@fakeedu.pk', 'a@uni.edu.pk.evil.test']) assert.equal((await api.beginEmailSignup(f.client, address, pass)).ok, false);
  assert.equal((await api.beginEmailSignup(f.client, email, 'short')).ok, false); assert.equal(f.calls.signup, 0);
  const disabled = fixture({ enabled: false }); assert.equal((await api.beginEmailSignup(disabled.client, email, pass)).ok, false); assert.equal(disabled.calls.signup, 0);
});
test('signup waits for confirmation and explicitly clears an unexpected automatic session', async () => {
  const f = fixture(); assert.deepEqual(await api.beginEmailSignup(f.client, email, pass), { ok: true }); assert.equal(f.calls.verify, 0);
  const bad = fixture({ immediateSession: true }); assert.equal((await api.beginEmailSignup(bad.client, email, pass)).ok, false); assert.equal(bad.calls.logout, 1);
});
test('confirmation checks code, trusted confirmation and matching university email; resend uses signup only', async () => {
  const f = fixture(); assert.equal((await api.confirmEmailSignup(f.client, email, 'wrong')).ok, false); assert.equal(f.calls.verify, 0);
  assert.equal((await api.confirmEmailSignup(f.client, email, '123456')).ok, true);
  for (const options of [{ verified: false }, { returnedEmail: 'other@synthetic.edu.pk' }, { returnedEmail: 'a@gmail.com' }]) {
    const bad = fixture(options); assert.equal((await api.confirmEmailSignup(bad.client, email, '123456')).ok, false); assert.equal(bad.calls.logout, 1);
  }
  assert.equal((await api.resendSignupCode(f.client, email)).ok, true); assert.equal(f.calls.resend, 1);
});
