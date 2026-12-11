import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { test } from 'node:test';
import { createClient } from '@supabase/supabase-js';
import { createStaffReviewHandler } from '../functions/_shared/staff-review-handler.mjs';

const id = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const reviewerId = id(3), operationId = id(41), requestId = id(31);
const now = Date.parse('2026-12-04T00:00:00Z');
const issuer = 'https://example.test/auth/v1';
const checks = { identity_matches: true, enrollment_confirmed: true, email_checked: true, address_confirmed: true, student_card_current: true, evidence_readable: true };
const approval = { operationId, requestId, decision: 'verified', checks, cardBackRequired: true, validUntil: '2027-01-01T00:00:00Z' };
function fixture({ user = {}, claims = {}, userError = false, claimsError = false, rpcError, wrongResult = false, throws = false } = {}) {
  const calls = [];
  const admin = {
    auth: {
      getUser: async (token) => { calls.push(['getUser', token]); return { error: userError ? {} : null, data: { user: {
        id: reviewerId, email: 'reviewer@example.test', email_confirmed_at: '2026-12-01T00:00:00Z',
        factors: [{ factor_type: 'totp', status: 'verified' }], ...user,
      } } }; },
      getClaims: async (token) => { calls.push(['getClaims', token]); return { error: claimsError ? {} : null, data: { claims: {
        sub: reviewerId, iss: issuer, aud: 'authenticated', role: 'authenticated', aal: 'aal2', session_id: id(51),
        exp: now / 1000 + 3600, iat: now / 1000 - 60, amr: [{ method: 'totp', timestamp: now / 1000 - 60 }], ...claims,
      } } }; },
    },
    rpc: async (name, args) => {
      calls.push([name, args]);
      if (throws) throw new Error('PRIVATE DATABASE/CREDENTIAL DETAILS');
      return { error: rpcError ? { code: rpcError, message: 'PRIVATE DATABASE/CREDENTIAL DETAILS' } : null, data: wrongResult ? id(42) : operationId };
    },
  };
  return { calls, handle: createStaffReviewHandler({ admin, issuer, now: () => now, allowedOrigins: ['http://localhost:8083'] }) };
}
function request({ input = approval, token = 'synthetic-staff-session', headers = {}, body } = {}) {
  return new Request('https://example.test/functions/v1/review-student-verification', {
    method: 'POST', headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}), ...headers },
    body: body ?? JSON.stringify(input),
  });
}
const rpcCalls = (f) => f.calls.filter(([name]) => name === 'review_student_verification');

test('staff review requires both online account and signed claim verification before any decision', async () => {
  const missing = fixture();
  assert.equal((await missing.handle(request({ token: null }))).status, 401);
  assert.deepEqual(missing.calls, []);
  for (const options of [{ userError: true }, { claimsError: true }, { user: { is_anonymous: true } }, { user: { email_confirmed_at: null } }, { user: { id: null } },
    { claims: { sub: id(4) } }, { claims: { iss: 'https://other.test/auth/v1' } }, { claims: { role: 'service_role' } },
    { claims: { aud: ['anon'] } }, { claims: { exp: now / 1000 } }, { claims: { exp: null } }, { claims: { iat: now / 1000 + 120 } },
    { claims: { nbf: now / 1000 + 60 } }, { claims: { session_id: null } }, { claims: { is_anonymous: true } }]) {
    const f = fixture(options);
    assert.equal((await f.handle(request())).status, 401);
    assert.deepEqual(rpcCalls(f), []);
  }
});

test('an AAL1, removed/unverified factor or non-TOTP session cannot approve even with claimed staff metadata', async () => {
  for (const options of [{ claims: { aal: 'aal1', user_metadata: { role: 'university_admin', mfa: true } } },
    { user: { factors: [] } }, { user: { factors: [{ factor_type: 'totp', status: 'unverified' }] } },
    { user: { factors: [{ factor_type: 'phone', status: 'verified' }] } }, { claims: { amr: [{ method: 'password' }] } }, { claims: { amr: null } }]) {
    const f = fixture(options);
    assert.equal((await f.handle(request())).status, 403);
    assert.deepEqual(rpcCalls(f), []);
  }
});

test('verified TOTP sessions derive the reviewer and MFA result; only whitelisted decision fields reach SQL', async () => {
  for (const claims of [{}, { aud: ['authenticated'], amr: [{ method: 'password' }, { method: 'totp' }] }]) {
    const f = fixture({ claims }); const response = await f.handle(request());
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { operationId, status: 'verified' });
    assert.equal(response.headers.get('cache-control'), 'no-store');
    assert.deepEqual(f.calls.slice(0, 2), [['getUser', 'synthetic-staff-session'], ['getClaims', 'synthetic-staff-session']]);
    assert.deepEqual(rpcCalls(f), [['review_student_verification', {
      p_operation_id: operationId, p_request_id: requestId, p_reviewer_id: reviewerId, p_mfa_verified: true,
      p_decision: 'verified', p_reason_code: null, p_checks: checks, p_card_back_required: true, p_valid_until: '2027-01-01T00:00:00.000Z',
    }]]);
  }
  const rejection = fixture();
  assert.equal((await rejection.handle(request({ input: { operationId, requestId, decision: 'rejected', reasonCode: 'unreadable_evidence', checks: {} } }))).status, 200);
  assert.equal(rpcCalls(rejection)[0][1].p_valid_until, null);
});

test('only the documented TOTP AMR object is accepted; password, OTP and invented/malformed methods fail', async () => {
  for (const amr of [[{ method: 'mfa/totp' }], ['totp'], [{ method: 'otp' }], [{ method: 'password' }], [{ method: null }]]) {
    const f = fixture({ claims: { amr } });
    assert.equal((await f.handle(request())).status, 403);
    assert.equal(rpcCalls(f).length, 0);
  }
});

test('forged authority fields, invalid decisions/checks, free-text rejection and missing expiry are rejected', async () => {
  for (const input of [null, [], { ...approval, reviewerId: id(4) }, { ...approval, mfaVerified: true }, { ...approval, universityId: id(11) },
    { ...approval, operationId: 'invalid' }, { ...approval, requestId: [requestId] }, { ...approval, operationId: [operationId] }, { ...approval, decision: 'approved' }, { ...approval, checks: [] },
    { ...approval, checks: { ...checks, identity_matches: 'true' } }, { ...approval, checks: { ...checks, extra: true } },
    { ...approval, checks: { ...checks, email_checked: false } }, { ...approval, cardBackRequired: null },
    { ...approval, validUntil: null }, { ...approval, validUntil: '2026-12-03T00:00:00Z' }, { ...approval, validUntil: 'invalid' }, { ...approval, validUntil: '2027-02-30T00:00:00Z' },
    { ...approval, reasonCode: 'unreadable_evidence' },
    { operationId, requestId, decision: 'rejected', checks: {}, reasonCode: 'Personal document text' },
    { operationId, requestId, decision: 'rejected', checks: {}, reasonCode: 'unreadable_evidence', validUntil: approval.validUntil }]) {
    const f = fixture();
    assert.equal((await f.handle(request({ input }))).status, 400);
    assert.deepEqual(rpcCalls(f), []);
  }
});

test('campus denial/conflicts and uncertain server outcomes expose generic messages only', async () => {
  for (const [options, status] of [[{ rpcError: '42501' }, 403], [{ rpcError: '22023' }, 409], [{ rpcError: '23505' }, 409],
    [{ rpcError: 'XX000' }, 503], [{ wrongResult: true }, 503], [{ throws: true }, 503]]) {
    const f = fixture(options); const response = await f.handle(request());
    assert.equal(response.status, status);
    const text = await response.text();
    for (const privateValue of ['PRIVATE', reviewerId, requestId, 'synthetic-staff-session']) assert.ok(!text.includes(privateValue));
    assert.equal(rpcCalls(f).length, 1);
  }
});

test('origin, method, MIME and bounded stream checks apply without accepting oversized or malformed JSON', async () => {
  const f = fixture();
  assert.equal((await f.handle(request({ headers: { origin: 'https://untrusted.test' } }))).status, 403);
  assert.equal(f.calls.length, 0);
  assert.equal((await f.handle(new Request('https://example.test'))).status, 405);
  const preflight = await f.handle(new Request('https://example.test', { method: 'OPTIONS', headers: { origin: 'http://localhost:8083' } }));
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get('access-control-allow-origin'), 'http://localhost:8083');
  for (const [options, status] of [[{ headers: { 'content-type': 'text/plain' } }, 415], [{ headers: { 'content-length': '8193' } }, 413], [{ body: '{' }, 400]]) {
    const invalid = fixture(); assert.equal((await invalid.handle(request(options))).status, status); assert.deepEqual(rpcCalls(invalid), []);
  }
  const stream = new ReadableStream({ start(controller) { controller.enqueue(new Uint8Array(4096)); controller.enqueue(new Uint8Array(4097)); controller.close(); } });
  const streamed = new Request('https://example.test', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer synthetic-staff-session' }, body: stream, duplex: 'half' });
  const bounded = fixture(); assert.equal((await bounded.handle(streamed)).status, 413); assert.deepEqual(rpcCalls(bounded), []);
});

test('real SDK verifies an asymmetric signature and rejects an edited assurance claim', async () => {
  const liveNow = Date.now();
  const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const kid = crypto.randomUUID();
  const jwk = { ...await crypto.subtle.exportKey('jwk', pair.publicKey), kid, alg: 'ES256', use: 'sig' };
  const encode = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');
  const header = encode({ alg: 'ES256', typ: 'JWT', kid });
  const payload = {
    sub: reviewerId, iss: issuer, aud: 'authenticated', role: 'authenticated', aal: 'aal2', session_id: id(51),
    exp: Math.floor(liveNow / 1000) + 3600, iat: Math.floor(liveNow / 1000) - 60,
    amr: [{ method: 'totp', timestamp: Math.floor(liveNow / 1000) - 60 }],
  };
  async function sign(claims) {
    const unsigned = `${header}.${encode(claims)}`;
    const signature = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, pair.privateKey, new TextEncoder().encode(unsigned));
    return `${unsigned}.${Buffer.from(signature).toString('base64url')}`;
  }
  let decisions = 0, keyFetches = 0;
  const admin = createClient('https://example.test', 'synthetic', {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { fetch: async (input, init) => {
      const url = new URL(typeof input === 'string' ? input : input.url);
      let body;
      if (url.pathname === '/auth/v1/user') body = { id: reviewerId, email: 'reviewer@example.test', email_confirmed_at: '2026-12-01T00:00:00Z', factors: [{ factor_type: 'totp', status: 'verified' }] };
      else if (url.pathname === '/auth/v1/.well-known/jwks.json') { keyFetches++; body = { keys: [jwk] }; }
      else if (url.pathname === '/rest/v1/rpc/review_student_verification') {
        const args = JSON.parse(init.body);
        assert.equal(args.p_reviewer_id, reviewerId); assert.equal(args.p_mfa_verified, true);
        decisions++; body = operationId;
      } else throw new Error('Unexpected test network request');
      return new Response(JSON.stringify(body), { headers: { 'content-type': 'application/json' } });
    } },
  });
  const handle = createStaffReviewHandler({ admin, issuer, now: () => liveNow });
  const input = { ...approval, validUntil: new Date(liveNow + 86400000).toISOString() };
  assert.equal((await handle(request({ input, token: await sign(payload) }))).status, 200);
  assert.equal(decisions, 1); assert.ok(keyFetches > 0);
  const aal1 = await sign({ ...payload, aal: 'aal1' });
  const edited = `${header}.${encode(payload)}.${aal1.split('.')[2]}`;
  assert.equal((await handle(request({ input, token: edited }))).status, 401);
  assert.equal((await handle(request({ input, token: await sign({ ...payload, aal: 'aal1' }) }))).status, 403);
  assert.equal((await handle(request({ input, token: await sign({ ...payload, iss: 'https://foreign.test/auth/v1' }) }))).status, 401);
  assert.equal(decisions, 1);
});
