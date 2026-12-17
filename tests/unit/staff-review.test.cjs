const assert = require('node:assert/strict');
const { test } = require('node:test');
const { readFileSync } = require('node:fs');
const ts = require('typescript');
const source = readFileSync(require('node:path').resolve(__dirname, '../../src/features/staff/staffReviewRepository.ts'), 'utf8');
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
const id = '00000000-0000-4000-8000-000000000001';
const session = { auth: { getSession: async () => ({ data: { session: { user: { id }, access_token: 'synthetic-token' } }, error: null }) } };
const signal = () => new AbortController().signal;
function repo(fetch) {
  const result = {};
  new Function('require', 'exports', 'fetch', 'process', compiled)((name) => {
    if (name.endsWith('/config')) return require('../../src/lib/supabase/config.ts');
    if (name.endsWith('/imageDataUri')) return require('../../src/lib/privacy/imageDataUri.ts');
    if (name.endsWith('/previewLease')) return require('../../src/lib/privacy/previewLease.ts');
    if (name.endsWith('/evidenceTypes')) return { evidenceLabels: { cnic_front: 'CNIC front' } };
    throw Error('Unexpected test dependency');
  }, result, fetch, { env: { EXPO_PUBLIC_SUPABASE_URL: 'https://synthetic.supabase.co', EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_synthetic_test_only' } });
  return result;
}
test('review validity rejects impossible, malformed and past dates and preserves Pakistan end-of-day', () => {
  const api = repo(() => { throw Error('No network expected'); });
  for (const date of ['2027-02-30', '2027-13-01', '2020-01-01', '2027-2-01', 'not-a-date']) assert.equal(api.reviewValidityDate(date), null);
  assert.equal(api.reviewValidityDate('2099-06-30'), '2099-06-30T23:59:59+05:00');
});
test('native-safe image encoding matches standard Base64 across padding, all byte values and the upload cap', () => {
  const { privateImageDataUri } = require('../../src/lib/privacy/imageDataUri.ts');
  for (const size of [1, 2, 3, 4, 255, 256, 257, 500000]) {
    const bytes = Uint8Array.from({ length: size }, (_, index) => index % 256);
    assert.equal(privateImageDataUri(bytes, 'image/jpeg'), `data:image/jpeg;base64,${Buffer.from(bytes).toString('base64')}`);
  }
  assert.throws(() => privateImageDataUri(new Uint8Array(500001), 'image/png'));
  assert.throws(() => privateImageDataUri(new Uint8Array(0), 'image/png'));
  assert.throws(() => privateImageDataUri(new Uint8Array(1), 'text/html'));
});
test('review repository rejects mismatched accounts before sending bearer credentials', async () => {
  let called = false;
  const api = repo(async () => { called = true; });
  await assert.rejects(api.loadReviewQueue(session, 'different-account', signal()), /Sign in/);
  assert.equal(called, false);
});
test('queue uses the current bearer and no client-supplied reviewer authority', async () => {
  const api = repo(async (url, init) => {
    assert.equal(url, 'https://synthetic.supabase.co/functions/v1/staff-verification');
    assert.equal(init.headers.Authorization, 'Bearer synthetic-token');
    assert.deepEqual(JSON.parse(init.body), { operation: 'queue' });
    return Response.json({ items: [], expiresAt: Date.now() + 30000 });
  });
  assert.deepEqual((await api.loadReviewQueue(session, id, signal())).items, []);
});
test('expired and overlong display leases fail closed', async () => {
  for (const expiresAt of [Date.now() - 1, Date.now() + 60000, 'tomorrow']) {
    const api = repo(async () => Response.json({ items: [], expiresAt }));
    await assert.rejects(api.loadReviewQueue(session, id, signal()), /could not be loaded/);
  }
});

test('preview leases tolerate server clock differences while staying below thirty seconds from request start', () => {
  const { normalizePreviewLease } = require('../../src/lib/privacy/previewLease.ts');
  const now = Date.parse('2026-12-04T12:00:00Z'), started = now - 1500;
  for (const skew of [-300000, -2000, 0, 2000, 300000]) {
    const server = now + skew;
    const deadline = normalizePreviewLease(server + 30000, new Date(server).toUTCString(), started, now);
    assert.ok(deadline > now); assert.ok(deadline <= started + 30000);
  }
  assert.equal(normalizePreviewLease(now + 60000, new Date(now).toUTCString(), started, now), null);
  assert.equal(normalizePreviewLease(now - 1, null, started, now), null);
  assert.equal(normalizePreviewLease(now + 30000, null, now - 30000, now), null);
  assert.equal(normalizePreviewLease('invalid', null, started, now), null);
});
test('document retrieval produces only bounded memory data and rejects wrong MIME, size and expiry', async () => {
  const make = (body, type = 'image/png', expires = Date.now() + 30000) => new Response(body, { headers: { 'content-type': type, 'x-preview-expires-at': String(expires) } });
  const api = repo(async () => make(new Uint8Array([1, 2, 3])));
  assert.equal((await api.loadReviewDocument(session, id, id, 'cnic_front', signal())).uri, 'data:image/png;base64,AQID');
  for (const response of [make('PRIVATE', 'text/html'), make(new Uint8Array(500001)), make('PRIVATE', 'image/png', Date.now() - 1)]) {
    const invalid = repo(async () => response);
    await assert.rejects(invalid.loadReviewDocument(session, id, id, 'cnic_front', signal()), /could not be loaded/);
  }
});
test('uncertain decisions are never retried automatically and do not expose server errors', async () => {
  for (const mode of ['network', 'server', 'malformed', 'conflict']) {
    let calls = 0;
    const api = repo(async () => {
      calls++;
      if (mode === 'network') throw Error('PRIVATE CONNECTION DETAIL');
      if (mode === 'malformed') return Response.json({ operationId: 'wrong', status: 'approved' });
      return Response.json({ error: 'PRIVATE DATABASE DETAIL' }, { status: mode === 'conflict' ? 409 : 503 });
    });
    await assert.rejects(api.recordReviewDecision(session, id, { requestId: id, operationId: id, decision: 'rejected', reasonCode: 'unreadable_evidence' }, signal()), (error) => error.uncertain === true && !error.message.includes('PRIVATE'));
    assert.equal(calls, 1);
  }
});

test('real student client and real Edge handler agree on approval, Pakistan expiry and rejection payloads', async () => {
  const { createStaffReviewHandler } = await import('../../supabase/functions/_shared/staff-review-handler.mjs');
  const now = Date.now(), issuer = 'https://synthetic.supabase.co/auth/v1', calls = [];
  const admin = { auth: {
    getUser: async () => ({ data: { user: { id, email: 'synthetic@example.test', email_confirmed_at: '2026-12-01T00:00:00Z', factors: [{ factor_type: 'totp', status: 'verified' }] } }, error: null }),
    getClaims: async () => ({ data: { claims: { sub: id, iss: issuer, role: 'authenticated', aud: 'authenticated', aal: 'aal2', amr: [{ method: 'totp' }],
      session_id: id, iat: Math.floor(now / 1000) - 60, exp: Math.floor(now / 1000) + 3600 } }, error: null }),
  }, rpc: async (name, args) => { calls.push({ name, args }); return { data: args.p_operation_id, error: null }; } };
  const handle = createStaffReviewHandler({ admin, issuer });
  const api = repo(async (url, init) => handle(new Request(url, init)));
  const approval = { operationId: id, requestId: id, decision: 'approved', checks: Object.fromEntries(Object.keys(api.reviewChecks).map(key => [key, true])), cardBackRequired: true, validUntil: api.reviewValidityDate('2099-06-30') };
  await api.recordReviewDecision(session, id, approval, signal());
  await api.recordReviewDecision(session, id, { operationId: id, requestId: id, decision: 'rejected', reasonCode: 'unreadable_evidence' }, signal());
  assert.equal(calls.length, 2);
  assert.equal(calls[0].name, 'review_student_verification');
  assert.equal(calls[0].args.p_decision, 'verified');
  assert.equal(calls[0].args.p_valid_until, '2099-06-30T18:59:59.000Z');
  assert.equal(calls[1].args.p_decision, 'rejected');
  assert.deepEqual(calls[1].args.p_checks, {});
  assert.equal(calls[1].args.p_valid_until, null);
});
