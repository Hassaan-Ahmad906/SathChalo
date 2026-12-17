import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createCallHandler, createCallWorker } from '../functions/_shared/call-handler.mjs';
const id = n => '00000000-0000-4000-8000-' + String(n).padStart(12, '0');
const stamp = Date.parse('2026-12-07T00:00:00Z');
const workerKey = 'ab'.repeat(32); // Synthetic fixture, never a provider key.
function fixture(overrides = {}) {
  const calls = [], events = [];
  const ticket = { ticketId: id(4), callId: id(2), room: 'sc-' + id(2), identity: 'p0', kind: 'voice',
    expiresAt: new Date(stamp + 20000).toISOString() };
  const admin = {
    auth: { getUser: async () => ({ data: { user: { id: id(1), email_confirmed_at: 'synthetic' } } }) },
    rpc: async (name, args) => {
      calls.push({ name, args }); events.push(name);
      return { data: name === 'prepare_call_ticket' ? ticket : name === 'confirm_call_ticket' ? true : null };
    },
  };
  const client = { rpc: async (name, args) => {
    calls.push({ name, args }); events.push(name);
    return { data: name === 'get_call_availability' ? { available: true } : { callId: id(2), status: 'accepted' } };
  } };
  const media = {
    publicUrl: 'wss://synthetic.livekit.cloud',
    ping: async () => { events.push('ping'); },
    createRoom: async room => { events.push('room'); assert.equal(room, ticket.room); },
    sign: async (...args) => { events.push('sign'); calls.push({ name: 'sign', args }); return 'synthetic-room-token'; },
  };
  const dependencies = { admin, media, userClient: () => client, allowedOrigins: ['http://localhost:8083'],
    now: () => stamp, pause: async () => {}, ...overrides };
  return { ...dependencies, calls, events, ticket, client, handler: createCallHandler(dependencies) };
}
const request = (body, headers = {}, method = 'POST') => new Request('https://example.test/call-session', {
  method, headers: { authorization: 'Bearer synthetic-user-session', 'content-type': 'application/json', ...headers },
  ...(method === 'POST' ? { body: typeof body === 'string' ? body : JSON.stringify(body) } : {}),
});
test('media credentials are returned only after online account validation, room creation and final reauthorization', async () => {
  const f = fixture(); const response = await f.handler(request({ action: 'join', callId: id(2) }));
  assert.equal(response.status, 200); assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.deepEqual(f.events, ['prepare_call_ticket', 'room', 'sign', 'confirm_call_ticket']);
  assert.deepEqual(f.calls.find(c => c.name === 'prepare_call_ticket').args, { p_actor: id(1), p_call_id: id(2) });
  assert.deepEqual(f.calls.find(c => c.name === 'sign').args, [f.ticket.room, 'p0', 'voice', 20]);
  assert.deepEqual(Object.keys(await response.json()).sort(), ['callId', 'expiresAt', 'token', 'url']);
});
test('forged actor/room/grant input and oversized or malformed payloads never touch the media provider', async () => {
  for (const input of [
    { action: 'join', callId: id(2), actorId: id(9) }, { action: 'join', callId: id(2), room: 'foreign' },
    { action: 'join', callId: id(2), grant: 'admin' }, { action: 'join', callId: 'invalid' },
    { action: 'respond', callId: id(2), operationId: id(3), accept: 'true' },
    '{', ' '.repeat(1025), null, [],
  ]) {
    const f = fixture(); const response = await f.handler(request(input));
    assert.ok([400, 413].includes(response.status)); assert.equal(f.events.length, 0);
  }
});
test('online auth rejection, anonymous and unconfirmed accounts cannot request admission', async () => {
  for (const user of [null, { id: id(1), is_anonymous: true, email_confirmed_at: 'synthetic' }, { id: id(1) }]) {
    const f = fixture({ admin: { auth: { getUser: async () => ({ data: { user } }) } } });
    assert.equal((await f.handler(request({ action: 'join', callId: id(2) }))).status, 401);
  }
});
test('origin checks allow explicit localhost and native requests, rejecting null and foreign origins', async () => {
  const f = fixture();
  for (const origin of ['null', 'https://foreign.test']) {
    assert.equal((await f.handler(request({}, { origin }))).status, 403);
  }
  const preflight = await f.handler(request(null, { origin: 'http://localhost:8083' }, 'OPTIONS'));
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get('access-control-allow-origin'), 'http://localhost:8083');
});
test('a revoked ticket cannot leak its signed token and provider failures use fixed safe messages', async () => {
  for (const source of ['confirm', 'provider']) {
    const f = fixture();
    if (source === 'confirm') {
      const base = f.admin.rpc;
      f.admin.rpc = async (name, args) => name === 'confirm_call_ticket' ? { data: false } : base(name, args);
    } else f.media.createRoom = async () => { throw new Error('PRIVATE_PROVIDER_DETAILS'); };
    const response = await f.handler(request({ action: 'join', callId: id(2) }));
    assert.equal(response.status, source === 'confirm' ? 409 : 503);
    assert.ok(!/PRIVATE|synthetic-room-token|ticketId/.test(await response.text()));
  }
});
test('invalid and expired internal tickets cannot create rooms or issue access', async () => {
  for (const [field, value] of [['room', 'foreign'], ['identity', 'p2'], ['kind', 'screen'], ['expiresAt', '2000-01-01']]) {
    const f = fixture(); f.ticket[field] = value;
    assert.equal((await f.handler(request({ action: 'join', callId: id(2) }))).status, 503);
    assert.ok(!f.events.includes('room'));
  }
});
test('invitation UUIDs reach the user-scoped RPC unchanged; no body actor is used', async () => {
  const f = fixture(); const response = await f.handler(request({ action: 'request', bookingId: id(8), operationId: id(3), kind: 'video' }));
  assert.equal(response.status, 200);
  assert.deepEqual(f.calls.find(c => c.name === 'request_call').args, { p_booking_id: id(8), p_operation_id: id(3), p_kind: 'video' });
});
test('cold starts wake real cleanup work and require actual fresh availability before inviting', async () => {
  const f = fixture(); let reads = 0;
  f.client.rpc = async name => ({ data: name === 'get_call_availability' ? { available: ++reads >= 3 } : { callId: id(2) } });
  assert.equal((await f.handler(request({ action: 'request', bookingId: id(8), operationId: id(3), kind: 'voice' }))).status, 200);
  assert.ok(f.events.includes('warm_call_worker')); assert.ok(!f.events.includes('ping'));
  const closed = fixture(); closed.client.rpc = async () => ({ data: { available: false } });
  assert.equal((await closed.handler(request({ action: 'request', bookingId: id(8), operationId: id(3), kind: 'voice' }))).status, 503);
});
test('decline/end remain restrictive user-authorized actions without a provider-health dependency', async () => {
  const f = fixture();
  for (const input of [{ action: 'respond', callId: id(2), operationId: id(3), accept: false }, { action: 'end', callId: id(2), operationId: id(5) }]) {
    assert.equal((await f.handler(request(input))).status, 200);
  }
  assert.deepEqual(f.events, ['respond_to_call', 'end_call']);
});
function workerFixture({ fail = false, busy = false, revisionChanged = false } = {}) {
  const events = [];
  const admin = { rpc: async (name, args) => {
    events.push({ name, args });
    if (name === 'claim_call_work') return { data: { lease: busy ? null : id(10), jobs: busy ? [] : [
      { callId: id(2), room: 'sc-' + id(2), cleanup: true, revision: '3' },
      { callId: id(3), room: 'sc-' + id(3), cleanup: false },
    ] } };
    return { data: name === 'record_call_work' && revisionChanged ? false : true };
  } };
  const media = {
    ping: async () => { events.push({ name: 'ping' }); },
    removeRoom: async room => { events.push({ name: 'remove', room }); if (fail) throw new Error('PRIVATE_PROVIDER_DETAILS'); },
    participants: async () => ['p0', 'p1'],
  };
  return { events, handler: createCallWorker({ admin, media }) };
}
const workerRequest = (headers = {}) => new Request('https://example.test/call-worker', {
  method: 'POST', headers: { 'x-call-worker-key': workerKey, ...headers }, body: '{}',
});
test('worker secret and origin gates run before any database or provider activity', async () => {
  const f = workerFixture();
  for (const headers of [{ 'x-call-worker-key': '' }, { origin: 'http://localhost:8083' }]) {
    assert.equal((await f.handler(workerRequest(headers))).status, 403);
  }
  assert.equal(f.events.length, 0);
});
test('worker processes only bounded claimed jobs and acknowledges the exact cleanup revision', async () => {
  const f = workerFixture(); const response = await f.handler(workerRequest());
  assert.equal(response.status, 200); assert.deepEqual(await response.json(), { checked: 2 });
  const recorded = f.events.filter(e => e.name === 'record_call_work');
  assert.equal(recorded[0].args.p_revision, '3'); assert.deepEqual(recorded[1].args.p_present, ['p0', 'p1']);
  assert.equal(f.events.at(-1).args.p_success, true);
});
test('failed cleanup and stale revisions never acknowledge healthy completion', async () => {
  for (const options of [{ fail: true }, { revisionChanged: true }]) {
    const f = workerFixture(options); const response = await f.handler(workerRequest());
    assert.equal(response.status, 503); assert.equal(f.events.at(-1).args.p_success, false);
    assert.ok(!/PRIVATE/.test(await response.text()));
  }
});
test('an already leased worker performs no provider request', async () => {
  const f = workerFixture({ busy: true });
  assert.equal((await f.handler(workerRequest())).status, 202);
  assert.deepEqual(f.events.map(e => e.name), ['claim_call_work']);
});
