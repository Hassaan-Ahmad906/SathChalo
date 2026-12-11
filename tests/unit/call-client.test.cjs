const assert = require('node:assert/strict');
const { test, before, after } = require('node:test');
const { readFileSync } = require('node:fs');
const ts = require('typescript');
const { PGlite } = require('@electric-sql/pglite');
const api = {};
new Function('exports', ts.transpileModule(readFileSync(require('node:path').resolve(__dirname, '../../src/features/calls/callRepository.ts'), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText)(api);
const db = new PGlite(); let fixture, t, id;
before(async () => { fixture = await import('../../supabase/tests/booking-fixture.mjs'); ({ ids: t, id } = fixture); await db.exec(await fixture.schemaSQL()); });
after(() => db.close());
const signal = () => new AbortController().signal;
async function sql(user, name, args) {
  await db.exec('savepoint call_request;set role authenticated');
  await db.query("select set_config('request.jwt.claim.sub',$1,false)", [user]);
  try {
    assert.match(name, /^[a-z_]+$/); const keys = Object.keys(args);
    keys.forEach(key => assert.match(key, /^p_[a-z_]+$/));
    const result = await db.query('select public.' + name + '(' + keys.map((key, i) => key + ' => $' + (i + 1)).join(',') + ') result', Object.values(args));
    return { data: result.rows[0].result, error: null };
  } catch (e) {
    await db.exec('rollback to savepoint call_request');
    return { data: null, error: { code: e.code, message: 'PRIVATE PROVIDER DETAIL' } };
  } finally { await db.exec('reset role;release savepoint call_request'); }
}
function client(user) {
  return {
    auth: { getSession: async () => ({ data: { session: { user: { id: user }, access_token: 'synthetic-account-bound-bearer' } }, error: null }) },
    rpc: (name, args) => ({ abortSignal: () => sql(user, name, args) }),
    functions: { invoke: async (name, { body, headers }) => {
      assert.equal(name, 'call-session'); assert.equal(headers.Authorization, 'Bearer synthetic-account-bound-bearer');
      const r = await (body.action === 'request' ? sql(user, 'request_call', { p_booking_id: body.bookingId, p_operation_id: body.operationId, p_kind: body.kind })
        : body.action === 'respond' ? sql(user, 'respond_to_call', { p_call_id: body.callId, p_operation_id: body.operationId, p_accept: body.accept })
          : sql(user, 'end_call', { p_call_id: body.callId, p_operation_id: body.operationId }));
      return r.error ? { error: { context: new Response('{}', { status: r.error.code === '42501' ? 403 : 409 }) } } : r;
    } },
  };
}
async function isolated(run) {
  await db.exec('begin');
  try {
    await db.exec(fixture.fixtureSQL());
    await db.exec('update sathchalo_private.media_control set enabled=true,scheduler_job_id=1,worker_secret_id=gen_random_uuid(),worker_last_success=clock_timestamp(),scheduler_last_tick=clock_timestamp()');
    const booking = (await sql(t.alice, 'request_booking', { p_operation_id: id(100), p_ride_id: t.ride, p_pickup_id: t.pickup })).data;
    await run(booking.bookingId);
  } finally { await db.exec('rollback'); }
}
test('actual client parses current SQL signaling, accepts as the derived recipient and reconciles an ended operation', () => isolated(async booking => {
  assert.equal(await api.callSetup(client(t.alice), t.alice, booking, signal()), true);
  const action = { action: 'request', operationId: id(500), bookingId: booking, kind: 'voice' };
  const call = await api.actOnCall(client(t.alice), t.alice, action, signal());
  assert.equal(call.status, 'ringing'); assert.ok(call.serverTime); assert.equal(call.route.origin, 'Public library');
  const incoming = (await api.listCalls(client(t.driver), t.driver, true, signal()))[0];
  assert.equal(incoming.incoming, true);
  const accepted = await api.actOnCall(client(t.driver), t.driver, { action: 'respond', callId: call.callId, operationId: id(600), accept: true }, signal());
  assert.equal(accepted.status, 'accepted');
  await api.actOnCall(client(t.alice), t.alice, { action: 'end', callId: call.callId, operationId: id(700) }, signal());
  assert.equal((await api.resolveCall(client(t.alice), t.alice, action.operationId, signal())).status, 'ended');
  assert.equal(await api.resolveCall(client(t.driver), t.driver, action.operationId, signal()), null);
  assert.ok(!/callerId|calleeId|phone|email|cnic|token/.test(JSON.stringify(call)));
}));
test('disabled media and active driving hide call actions without changing student portal access', () => isolated(async booking => {
  await db.exec('update sathchalo_private.media_control set enabled=false');
  assert.equal(await api.callSetup(client(t.alice), t.alice, booking, signal()), false);
  await assert.rejects(api.actOnCall(client(t.alice), t.alice, { action: 'request', bookingId: booking, operationId: id(500), kind: 'video' }, signal()), e => !e.uncertain);
}));
test('account changes and aborted reads cannot issue a call request under another session', async () => {
  let requests = 0; const c = { ...client(t.bob), rpc: () => { requests++; throw Error('Unexpected'); } };
  await assert.rejects(api.listCalls(c, t.alice, true, signal()), e => e.denied);
  const abort = new AbortController(); abort.abort();
  await assert.rejects(api.listCalls(client(t.alice), t.alice, true, abort.signal), e => e.denied);
  assert.equal(requests, 0);
});
test('uncertain call actions retain their exact reference and never expose provider errors', async () => {
  const bodies = [], action = { action: 'request', bookingId: id(300), operationId: id(500), kind: 'voice' };
  const c = { ...client(t.alice), functions: { invoke: async (_, { body }) => { bodies.push(body); return { error: { context: new Response('PRIVATE', { status: 503 }) } }; } } };
  for (let i = 0; i < 2; i++) await assert.rejects(api.actOnCall(c, t.alice, action, signal()), e => e.uncertain && !e.message.includes('PRIVATE'));
  assert.deepEqual(bodies[0], bodies[1]);
});
test('malformed signaling, excessive deadlines and foreign admission hosts are rejected', () => isolated(async booking => {
  const real = await api.actOnCall(client(t.alice), t.alice, { action: 'request', bookingId: booking, operationId: id(500), kind: 'voice' }, signal());
  for (const change of [{ deadline: '2099-01-01T00:00:00Z' }, { displayName: '\u0001private' }, { status: 'surprise' }]) {
    const c = { ...client(t.alice), rpc: () => ({ abortSignal: async () => ({ data: [{ ...real, ...change }] }) }) };
    await assert.rejects(api.listCalls(c, t.alice, true, signal()));
  }
  const accepted = { ...real, status: 'accepted' };
  const c = { ...client(t.alice), functions: { invoke: async () => ({ data: { callId: real.callId, url: 'wss://foreign.test', token: 'synthetic-not-real-token', expiresAt: real.deadline } }) } };
  await assert.rejects(api.joinCall(c, t.alice, accepted, signal()));
}));
test('the visible countdown uses server time, reserves cleanup headroom and cannot extend with a changed phone clock', () => {
  const call = { status: 'accepted', deadline: '2026-12-08T00:05:00Z', serverTime: '2026-12-08T00:00:00Z' };
  assert.equal(api.callSecondsRemaining(call), 270);
  assert.equal(api.callSecondsRemaining(call, 120000), 150);
  assert.equal(api.callSecondsRemaining(call, 600000), 0);
  assert.equal(api.callSecondsRemaining({ ...call, status: 'ringing', deadline: '2026-12-08T00:00:20Z' }, 5000), 15);
});
