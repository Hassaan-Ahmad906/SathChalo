const assert = require('node:assert/strict');
const { test, before, after } = require('node:test');
const { readFileSync } = require('node:fs');
const ts = require('typescript');
const { PGlite } = require('@electric-sql/pglite');
const api = {};
new Function('exports', ts.transpileModule(readFileSync(require('node:path').resolve(__dirname, '../../src/features/chat/chatRepository.ts'), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText)(api);
const db = new PGlite(); let fixture, t, id;
before(async () => { fixture = await import('../../supabase/tests/booking-fixture.mjs'); ({ ids: t, id } = fixture); await db.exec(await fixture.schemaSQL()); });
after(() => db.close());
const signal = () => new AbortController().signal;
function client(user) { return { auth: { getSession: async () => ({ data: { session: { user: { id: user } } }, error: null }) }, rpc: (name, args) => ({ abortSignal: async () => {
  assert.match(name, /^[a-z_]+$/); await db.exec('savepoint chat_request;set role authenticated'); await db.query("select set_config('request.jwt.claim.sub',$1,false)", [user]);
  try { const keys = Object.keys(args); keys.forEach(k => assert.match(k, /^p_[a-z_]+$/)); const r = await db.query('select public.' + name + '(' + keys.map((k, i) => k + ' => $' + (i + 1)).join(',') + ') result', Object.values(args)); return { data: r.rows[0].result, error: null, status: 200 }; }
  catch (e) { await db.exec('rollback to savepoint chat_request'); return { data: null, error: { code: e.code, message: 'PRIVATE PROVIDER DETAIL' }, status: e.code === '42501' ? 403 : e.code === '54000' ? 500 : 400 }; }
  finally { await db.exec('reset role;release savepoint chat_request'); }
} }) }; }
async function setup() { await db.exec('begin'); await db.exec(fixture.fixtureSQL()); const r = await db.query("select set_config('request.jwt.claim.sub',$1,false)", [t.alice]); assert.equal(r.rows.length, 1); return (await db.query('select public.request_booking($1,$2,$3) r', [id(100), t.ride, t.pickup])).rows[0].r.bookingId; }
async function isolated(run) { const booking = await setup(); try { await run(booking); } finally { await db.exec('rollback'); } }

test('actual mobile chat client exchanges messages, deduplicates sends, keeps private identities out and advances unread', () => isolated(async booking => {
  const alice = client(t.alice), driver = client(t.driver), op = { kind: 'send', id: id(501), body: 'Meet at the public library.' };
  const first = await api.sendMessage(alice, t.alice, booking, op, signal());
  assert.deepEqual(await api.sendMessage(alice, t.alice, booking, op, signal()), first);
  const page = await api.loadConversation(driver, t.driver, booking, signal()); assert.equal(page.context.unread, 1); assert.equal(page.messages.length, 1); assert.equal(page.messages[0].clientId, null);
  assert.ok(!/senderId|phone|email|studentNo|plate/.test(JSON.stringify(page)));
  assert.equal((await api.markRead(driver, t.driver, booking, first.seq, signal())).unread, 0);
  assert.equal((await api.listChats(driver, t.driver, signal()))[0].unread, 0);
}));
test('actual blocked threads retain history, deny new messages and unblock only with bound operations', () => isolated(async booking => {
  const alice = client(t.alice), driver = client(t.driver);
  await api.sendMessage(alice, t.alice, booking, { kind: 'send', id: id(501), body: 'Public meeting point.' }, signal());
  await api.setBlock(alice, t.alice, booking, { kind: 'block', id: id(601), blocked: true }, signal());
  const page = await api.loadConversation(driver, t.driver, booking, signal()); assert.equal(page.context.reason, 'blocked'); assert.equal(page.messages.length, 1);
  await assert.rejects(api.sendMessage(driver, t.driver, booking, { kind: 'send', id: id(502), body: 'Denied message' }, signal()), e => e.code === '42501' && !e.uncertain && !e.message.includes('PRIVATE'));
  await assert.rejects(api.setBlock(alice, t.alice, booking, { kind: 'block', id: id(601), blocked: false }, signal()), e => e.code === '23505');
}));
test('reconnect fetches multiple actual SQL pages with bigint-safe ordered sequences and no duplicates', () => isolated(async booking => {
  await db.exec("select setval('public.messages_seq_seq',9007199254740995)");
  await db.query("insert into public.messages(booking_id,sender_id,client_id,body) select $1,$2,gen_random_uuid(),'Synthetic message '||n from generate_series(1,61) n", [booking, t.alice]);
  const page = await api.loadConversation(client(t.driver), t.driver, booking, signal());
  assert.equal(page.messages.length, 61); assert.equal(new Set(page.messages.map(m => m.id)).size, 61); assert.equal(page.messages[0].seq, '9007199254740996');
  assert.ok(BigInt(page.messages[60].seq) > BigInt(page.messages[0].seq));
}));
test('changed account, aborted reads and malformed identifiers never issue a chat request', async () => {
  let calls = 0; const c = { auth: { getSession: async () => ({ data: { session: { user: { id: t.bob } } } }) }, rpc: () => { calls++; throw Error('Unexpected'); } };
  await assert.rejects(api.listChats(c, t.alice, signal()), e => e.code === 'AUTH');
  await assert.rejects(api.loadConversation(c, t.alice, 'invalid', signal()));
  const controller = new AbortController(); controller.abort(); await assert.rejects(api.listChats(client(t.alice), t.alice, controller.signal)); assert.equal(calls, 0);
});
test('lost or malformed send responses remain uncertain and retry preserves the client reference', async () => {
  const op = { kind: 'send', id: id(501), body: 'Synthetic message' }, args = [];
  for (const result of [{ status: 503, error: { code: '42501', message: 'PRIVATE' } }, { status: 200, data: {}, error: null }]) {
    const c = { auth: client(t.alice).auth, rpc: (name, value) => { args.push(value); return { abortSignal: async () => result }; } };
    await assert.rejects(api.sendMessage(c, t.alice, t.ride, op, signal()), e => e.uncertain && !e.message.includes('PRIVATE'));
  }
  assert.equal(args[0].p_client_id, args[1].p_client_id);
});
test('DTO guards reject invalid sequences, oversized or identity-bearing malformed history', () => isolated(async booking => {
  for (const seq of ['01', '-1', '9223372036854775808', 1]) assert.throws(() => api.sequence(seq));
  const original = await api.loadConversation(client(t.alice), t.alice, booking, signal());
  const c = { auth: client(t.alice).auth, rpc: () => ({ abortSignal: async () => ({ data: { ...original, messages: [{ id: id(701), seq: '1', clientId: id(702), mine: false, body: 'PRIVATE', createdAt: '2026-12-05T00:00:00Z' }], hasMore: false }, error: null, status: 200 }) }) };
  await assert.rejects(api.loadConversation(c, t.alice, booking, signal()));
}));
