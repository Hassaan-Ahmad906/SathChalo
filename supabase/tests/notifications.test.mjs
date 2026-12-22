import assert from 'node:assert/strict';
import { before, after, test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';
import { schemaSQL, fixtureSQL, ids as t, id } from './booking-fixture.mjs';
const db = new PGlite(); before(async () => db.exec(await schemaSQL())); after(() => db.close());
async function api(user, sql, args = [], role = 'authenticated') {
  await db.exec('savepoint operation');
  try { await db.exec('set local role ' + role); await db.query("select set_config('request.jwt.claim.sub',$1,true)", [user ?? '']); const result = (await db.query(sql, args)).rows[0]?.result; await db.exec('reset role;release savepoint operation'); return result; }
  catch (e) { await db.exec('rollback to savepoint operation;release savepoint operation'); throw e; }
}
async function fixture(run) { await db.exec('begin'); try { await db.exec(fixtureSQL()); const b = await api(t.alice, 'select public.request_booking($1,$2,$3) result', [id(100), t.ride, t.pickup]); await run(b.bookingId); } finally { await db.exec('rollback'); } }
const list = (user = t.driver, at = null, before = null, limit = 25) => api(user, 'select public.list_my_notifications($1,$2,$3) result', [at, before, limit]);
const read = (n, user = t.driver) => api(user, 'select public.read_notification($1,$2) result', [n.id, n.revision]);
test('notification inbox is owner-only, minimal and current-campus scoped', () => fixture(async () => {
  const result = await list(); assert.equal(result.items.length, 1); assert.equal(result.unread, 1); assert.equal(result.items[0].type, 'booking_requested');
  assert.deepEqual(Object.keys(result.items[0]).sort(), ['bookingId', 'createdAt', 'id', 'readAt', 'revision', 'rideId', 'type']);
  assert.equal((await list(t.bob)).items.length, 0); await assert.rejects(read(result.items[0], t.bob), { code: '42501' });
  await db.query('update public.profiles set campus_id=$1 where id=$2', [t.campus2, t.driver]); assert.equal((await list()).items.length, 0); await assert.rejects(read(result.items[0]), { code: '42501' });
}));
test('revoked, unapproved and anonymous users cannot list or acknowledge updates', () => fixture(async () => {
  const n = (await list()).items[0]; await db.query("update public.profiles set verification_status='suspended' where id=$1", [t.driver]);
  await assert.rejects(list(), { code: '42501' }); await assert.rejects(read(n), { code: '42501' }); await assert.rejects(list(t.pending), { code: '42501' });
  for (const role of ['anon', 'service_role']) await assert.rejects(api(t.driver, 'select public.list_my_notifications() result', [], role), { code: '42501' });
}));
test('acknowledgment is idempotent and a stale version cannot hide a newer message', () => fixture(async booking => {
  await api(t.alice, 'select public.send_chat_message($1,$2,$3) result', [booking, id(501), 'Synthetic first message']);
  const n = (await list()).items.find(n => n.type === 'message_received'); assert.equal(n.revision, '1');
  assert.equal((await read(n)).read, true); const hints = (await db.query('select count(*) n from realtime.messages')).rows[0].n; await read(n); assert.equal((await db.query('select count(*) n from realtime.messages')).rows[0].n, hints);
  await api(t.alice, 'select public.send_chat_message($1,$2,$3) result', [booking, id(502), 'Synthetic second message']);
  assert.deepEqual(await read(n), { id: n.id, read: false, changed: true });
  const latest = (await list()).items.find(n => n.type === 'message_received'); assert.equal(latest.revision, '2'); assert.equal(latest.readAt, null); assert.equal((await read(latest)).read, true);
}));
test('keyset pages are stable for tied timestamps and invalid cursors are rejected', () => fixture(async booking => {
  await api(t.driver, 'select public.accept_booking($1,$2) result', [id(200), booking]); await db.exec("update public.notifications set created_at='2026-12-05T00:00:00Z'");
  const first = await list(t.driver, null, null, 1); assert.equal(first.hasMore, true); const next = await list(t.driver, first.items[0].createdAt, first.items[0].id, 1);
  assert.equal(next.hasMore, false); assert.notEqual(first.items[0].id, next.items[0].id);
  for (const args of [[null, id(1), 25], ['infinity', id(1), 25], [null, null, 51]]) await assert.rejects(list(t.driver, ...args), { code: '22023' });
}));
test('booking notifications emit only private empty owner refresh hints', () => fixture(async () => {
  const hints = (await db.query('select topic,payload,event,private from realtime.messages')).rows; assert.ok(hints.length > 0);
  for (const h of hints) { assert.equal(h.private, true); assert.equal(h.event, 'refresh'); assert.deepEqual(h.payload, {}); assert.equal(h.topic, 'sathchalo:user:' + t.driver); }
}));
