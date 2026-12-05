import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { test } from 'node:test';
import jpeg from 'jpeg-js';
import { createVerificationHandler } from '../functions/_shared/verification-handler.mjs';
import { png } from './evidence-fixture.mjs';

const userId = '00000000-0000-4000-8000-000000000001';
const requestId = '00000000-0000-4000-8000-000000000031';
const kinds = ['cnic_front', 'cnic_back', 'student_card_front', 'address_proof'];
const identity = { cnic: '00000-0000000-0', phone: '03000000000', address: { line1: 'Synthetic street', area: 'Demo area', city: 'Lahore' }, consentAccepted: true, addressConfirmed: true, detailsAccurate: true };
const secrets = { encryptionKeyBase64: Buffer.alloc(32, 1).toString('base64'), digestKeyBase64: Buffer.alloc(32, 2).toString('base64'), keyVersion: 1 };
function fixture({ authError = false, userOverrides = {}, admissionCode, uploadError = false, submitError = false, committed = false, abortError = false, secretOverrides = {}, reportingThrows = false } = {}) {
  const calls = [], uploads = [], removed = [], failures = [];
  const bucket = {
    upload: async (path, bytes, options) => { uploads.push({ path, bytes, options }); return { error: uploadError ? {} : null }; },
    remove: async (paths) => { removed.push(...paths); return { error: null }; },
  };
  const admin = {
    auth: { getUser: async (token) => { calls.push(['getUser', token]); return { data: { user: { id: userId, email: 'demo@example.test', email_confirmed_at: '2026-12-01T00:00:00Z', ...userOverrides } }, error: authError ? {} : null }; } },
    storage: { from: (name) => { assert.equal(name, 'verification-evidence'); return bucket; } },
    rpc: async (name, args) => {
      calls.push([name, args]);
      if (name === 'begin_student_verification_upload') return { data: requestId, error: admissionCode ? { code: admissionCode } : null };
      if (name === 'submit_student_verification') return { data: requestId, error: submitError ? { message: 'PRIVATE DATABASE DETAILS' } : null };
      if (name === 'abort_student_verification_upload') return { data: !committed, error: abortError ? {} : null };
      throw new Error('Unexpected RPC');
    },
  };
  return { handle: createVerificationHandler({ admin, jpeg, secrets: { ...secrets, ...secretOverrides }, allowedOrigins: ['http://localhost:8083'], reportFailure: (failure) => {
    failures.push(failure);
    if (reportingThrows) throw new Error('Private diagnostics backend failure');
  } }), calls, uploads, removed, failures };
}
function request({ mutate, headers = {}, token = true } = {}) {
  const form = new FormData();
  form.set('identity', JSON.stringify(identity)); form.set('studentCardHasBack', 'false');
  for (const kind of kinds) form.set(kind, new Blob([png()], { type: 'image/png' }), `${kind}.png`);
  mutate?.(form);
  return new Request('https://example.test/functions/v1/submit-student-verification', { method: 'POST', headers: { ...(token ? { authorization: 'Bearer synthetic-user-token' } : {}), ...headers }, body: form });
}

test('endpoint validates server auth and rejects client-provided account identifiers', async () => {
  const missing = fixture();
  assert.equal((await missing.handle(request({ token: false }))).status, 401);
  assert.equal(missing.calls.length, 0);
  const expired = fixture({ authError: true });
  assert.equal((await expired.handle(request())).status, 401);
  assert.equal(expired.uploads.length, 0);
  for (const userOverrides of [{ is_anonymous: true }, { email_confirmed_at: null }, { id: null }]) {
    const unconfirmed = fixture({ userOverrides });
    assert.equal((await unconfirmed.handle(request())).status, 401);
    assert.equal(unconfirmed.uploads.length, 0);
  }
  const forged = fixture();
  assert.equal((await forged.handle(request({ mutate: (form) => form.set('userId', 'another-account') }))).status, 400);
  assert.equal(forged.calls.length, 1);
});
test('valid submission stores canonical private paths and sends only ciphertext to SQL', async () => {
  const f = fixture(); const response = await f.handle(request());
  assert.equal(response.status, 201);
  assert.deepEqual(await response.json(), { requestId, status: 'pending' });
  assert.deepEqual(f.uploads.map(({ path }) => path), kinds.map((kind) => `${requestId}/${kind}.png`));
  assert.ok(f.uploads.every(({ options }) => options.upsert === false && options.contentType === 'image/png'));
  const submission = f.calls.find(([name]) => name === 'submit_student_verification')[1];
  assert.equal(submission.p_user_id, userId);
  assert.match(submission.p_cnic_digest, /^\\x[0-9a-f]{64}$/);
  assert.match(submission.p_sealed_identity, /^\\x[0-9a-f]+$/);
  assert.ok(!JSON.stringify(submission).includes('Synthetic street'));
  assert.equal(f.removed.length, 0);
  const reverse = fixture();
  const reverseResponse = await reverse.handle(request({ mutate: (form) => {
    form.set('studentCardHasBack', 'true');
    form.set('student_card_back', new Blob([png()], { type: 'image/png' }), 'back.png');
  } }));
  assert.equal(reverseResponse.status, 201);
  assert.equal(reverse.uploads.length, 5);
});
test('consent, required documents, reverse-side declaration and duplicate fields are enforced', async () => {
  for (const mutate of [
    (form) => form.set('identity', JSON.stringify({ ...identity, consentAccepted: false })),
    (form) => form.set('identity', JSON.stringify({ ...identity, addressConfirmed: false })),
    (form) => form.set('identity', JSON.stringify({ ...identity, detailsAccurate: false })),
    (form) => form.delete('address_proof'),
    (form) => form.set('studentCardHasBack', 'true'),
    (form) => form.delete('studentCardHasBack'),
    (form) => form.append('identity', '{}'),
  ]) {
    const f = fixture();
    assert.equal((await f.handle(request({ mutate }))).status, 400);
    assert.equal(f.uploads.length, 0);
    assert.equal(f.calls.length, 1);
  }
});
test('budget denial avoids decoding/upload; invalid image and partial uploads are safely aborted', async () => {
  const limited = fixture({ admissionCode: 'P0001' });
  assert.equal((await limited.handle(request())).status, 429);
  assert.equal(limited.uploads.length, 0);
  const invalid = fixture();
  assert.equal((await invalid.handle(request({ mutate: (form) => form.set('cnic_back', new Blob(['fake image'], { type: 'image/png' }), 'back.png') }))).status, 400);
  assert.deepEqual(invalid.removed, [`${requestId}/cnic_front.png`]);
  const lostUpload = fixture({ uploadError: true });
  assert.equal((await lostUpload.handle(request())).status, 503);
  assert.deepEqual(lostUpload.removed, [`${requestId}/cnic_front.png`]);
});
test('uncertain commit or abort never deletes submitted evidence or exposes server errors', async () => {
  for (const options of [{ committed: true }, { abortError: true }]) {
    const f = fixture({ submitError: true, ...options });
    const response = await f.handle(request());
    assert.equal(response.status, 503);
    assert.ok(!(await response.text()).includes('PRIVATE DATABASE DETAILS'));
    assert.equal(f.removed.length, 0);
  }
});

test('unexpected failure diagnostics expose fixed stage/status only and cannot break cleanup', async () => {
  for (const [options, stage] of [
    [{ secretOverrides: { keyVersion: 0 } }, 'identity'],
    [{ uploadError: true, reportingThrows: true }, 'storage'],
    [{ submitError: true, committed: true }, 'submission'],
  ]) {
    const f = fixture(options);
    const response = await f.handle(request());
    assert.equal(response.status, 503);
    assert.deepEqual(f.failures, [{ stage, status: 503 }]);
    const serialized = JSON.stringify(f.failures);
    for (const sensitive of [userId, requestId, identity.cnic, identity.phone, identity.address.line1, 'PRIVATE', 'keyVersion']) assert.ok(!serialized.includes(sensitive));
    assert.ok(!(await response.text()).includes('Private diagnostics'));
    if (stage === 'identity') assert.equal(f.calls.length, 1);
    if (stage === 'storage') assert.deepEqual(f.removed, [`${requestId}/cnic_front.png`]);
    if (stage === 'submission') assert.equal(f.removed.length, 0);
  }
  const invalid = fixture({ authError: true });
  assert.equal((await invalid.handle(request())).status, 401);
  assert.deepEqual(invalid.failures, []);
});
test('untrusted origins and oversized bodies fail without Storage access', async () => {
  const f = fixture();
  assert.equal((await f.handle(request({ headers: { origin: 'https://untrusted.test' } }))).status, 403);
  assert.equal((await f.handle(request({ headers: { 'content-length': '2600001' } }))).status, 413);
  // The measured stream limit also applies without a declared Content-Length.
  const stream = new ReadableStream({ start(controller) {
    controller.enqueue(new Uint8Array(1400000));
    controller.enqueue(new Uint8Array(1400000));
    controller.close();
  } });
  const streamed = new Request('https://example.test', { method: 'POST', headers: {
    authorization: 'Bearer synthetic-user-token', 'content-type': 'multipart/form-data; boundary=fixture',
  }, body: stream, duplex: 'half' });
  assert.equal((await f.handle(streamed)).status, 413);
  assert.equal(f.uploads.length, 0);
  assert.equal((await f.handle(new Request('https://example.test', { method: 'GET' }))).status, 405);
  const preflight = await f.handle(new Request('https://example.test', { method: 'OPTIONS', headers: { origin: 'http://localhost:8083' } }));
  assert.equal(preflight.status, 204); assert.equal(preflight.headers.get('access-control-allow-origin'), 'http://localhost:8083');
});
