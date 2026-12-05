const assert = require('node:assert/strict');
const { test, before, after } = require('node:test');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const ts = require('typescript');
const { PGlite } = require('@electric-sql/pglite');
const chat = {}, api = {};
const compile = path => ts.transpileModule(readFileSync(resolve(__dirname, path), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
new Function('exports', compile('../../src/features/chat/chatRepository.ts'))(chat);
new Function('exports', 'require', compile('../../src/features/notifications/notificationRepository.ts'))(api, name => { assert.equal(name, '@/features/chat/chatRepository'); return chat; });
const db = new PGlite(); let fixture, t, id;
before(async () => { fixture = await import('../../supabase/tests/booking-fixture.mjs'); ({ ids: t, id } = fixture); await db.exec(await fixture.schemaSQL()); }); after(() => db.close());
const signal = () => new AbortController().signal;
function client(user) { return { auth: { getSession: async () => ({ data: { session: { user: { id: user } } } }) }, rpc: (name, args) => ({ abortSignal: async () => {
  assert.match(name, /^[a-z_]+$/); await db.exec('savepoint request;set role authenticated'); await db.query("select set_config('request.jwt.claim.sub',$1,false)", [user]);
  try { const keys = Object.keys(args); const r = await db.query('select public.' + name + '(' + keys.map((k, i) => k + ' => $' + (i + 1)).join(',') + ') result', Object.values(args)); return { data: r.rows[0].result, error: null, status: 200 }; }
  catch (e) { await db.exec('rollback to savepoint request'); return { data: null, error: { code: e.code, message: 'PRIVATE' }, status: e.code === '42501' ? 403 : 400 }; }
  finally { await db.exec('reset role;release savepoint request'); }
} }) }; }
async function fixtureRun(run) { await db.exec('begin'); try { await db.exec(fixture.fixtureSQL()); await db.query("select set_config('request.jwt.claim.sub',$1,false)", [t.alice]); const r = await db.query('select public.request_booking($1,$2,$3) result', [id(100), t.ride, t.pickup]); await run(r.rows[0].result.bookingId); } finally { await db.exec('rollback'); } }
test('actual notification client reads minimal owner alerts and acknowledges the expected version', () => fixtureRun(async () => {
  const c = client(t.driver), result = await api.listNotifications(c, t.driver, signal()); assert.equal(result.unread, 1); assert.equal(result.items[0].type, 'booking_requested');
  assert.equal((await api.readNotification(c, t.driver, result.items[0], signal())).read, true); assert.equal((await api.listNotifications(c, t.driver, signal())).unread, 0);
  assert.ok(!/body|sender|phone|name|email/.test(JSON.stringify(result)));
}));
test('actual stale acknowledgment preserves a newer message notification', () => fixtureRun(async booking => {
  const alice = client(t.alice), driver = client(t.driver);
  await chat.sendMessage(alice, t.alice, booking, { kind: 'send', id: id(501), body: 'Synthetic first message' }, signal());
  const n = (await api.listNotifications(driver, t.driver, signal())).items.find(n => n.type === 'message_received');
  await chat.sendMessage(alice, t.alice, booking, { kind: 'send', id: id(502), body: 'Synthetic second message' }, signal());
  assert.deepEqual(await api.readNotification(driver, t.driver, n, signal()), { read: false, changed: true });
  assert.equal((await api.listNotifications(driver, t.driver, signal())).items.find(n => n.type === 'message_received').readAt, null);
}));
test('notification account, cursor and abort guards issue no requests on invalid input', async () => {
  let calls = 0; const c = { auth: client(t.bob).auth, rpc: () => { calls++; throw Error('Unexpected'); } };
  await assert.rejects(api.listNotifications(c, t.driver, signal()), e => e.code === 'AUTH');
  await assert.rejects(api.listNotifications(c, t.bob, signal(), { id: id(1), createdAt: 'invalid' }));
  const controller = new AbortController(); controller.abort(); await assert.rejects(api.listNotifications(c, t.bob, controller.signal)); assert.equal(calls, 0);
});
test('malformed DTOs and untrusted provider errors reveal no body, credentials or raw error text', async () => {
  const c = data => ({ auth: client(t.driver).auth, rpc: () => ({ abortSignal: async () => ({ data, error: null, status: 200 }) }) });
  await assert.rejects(api.listNotifications(c({ items: [], hasMore: true, unread: 0 }), t.driver, signal()));
  const error = { auth: client(t.driver).auth, rpc: () => ({ abortSignal: async () => ({ error: { message: 'PRIVATE', code: 'XX000' }, status: 503 }) }) };
  await assert.rejects(api.listNotifications(error, t.driver, signal()), e => !e.message.includes('PRIVATE'));
});
