import assert from 'node:assert/strict';
import { before, after, test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';
import { schemaSQL, fixtureSQL, ids as t, id } from './booking-fixture.mjs';
const db = new PGlite();
before(async () => db.exec(await schemaSQL()));
after(() => db.close());
// Fixed synthetic worker key, never a provider/project credential.
const key = 'ab'.repeat(32);
async function api(user, sql, args = [], role = 'authenticated') {
  await db.exec('savepoint operation');
  try {
    await db.exec('set local role ' + role);
    await db.query("select set_config('request.jwt.claim.sub',$1,true)", [user ?? '']);
    const result = (await db.query(sql, args)).rows[0]?.result;
    await db.exec('reset role;release savepoint operation'); return result;
  } catch (e) { await db.exec('rollback to savepoint operation;release savepoint operation'); throw e; }
}
const server = (sql, args = []) => api(null, sql, args, 'service_role');
const prepare = (actor, call) => server('select public.prepare_call_ticket($1,$2) result', [actor, call]);
const confirm = (actor, ticket) => server('select public.confirm_call_ticket($1,$2) result', [actor, ticket]);
const claim = (workerKey = key) => server('select public.claim_call_work($1) result', [workerKey]);
const finish = (lease, success = true) => server('select public.finish_call_work($1,$2,$3) result', [key, lease, success]);
const record = (lease, call, revision = null, present = null) =>
  server('select public.record_call_work($1,$2,$3,$4,$5) result', [key, lease, call, revision, present]);
async function fixture(run) {
  await db.exec('begin');
  try {
    await db.exec(fixtureSQL());
    await db.query("update sathchalo_private.media_control set enabled=true,worker_last_success=clock_timestamp(),scheduler_last_tick=clock_timestamp(),worker_key_hash=sha256(convert_to($1,'UTF8')),worker_key_expires_at=clock_timestamp()+interval '30 seconds'", [key]);
    const booking = await api(t.alice, 'select public.request_booking($1,$2,$3) result', [id(100), t.ride, t.pickup]);
    const call = await api(t.alice, 'select public.request_call($1,$2,$3) result', [booking.bookingId, id(500), 'video']);
    await run(call.callId, booking.bookingId);
  } finally { await db.exec('rollback'); }
}
const accept = call => api(t.driver, 'select public.respond_to_call($1,$2,true) result', [call, id(600)]);
const end = call => api(t.alice, 'select public.end_call($1,$2) result', [call, id(700)]);

test('admission requires recipient acceptance; only the two derived parties get bounded pseudonymous tickets', () => fixture(async call => {
  await assert.rejects(prepare(t.alice, call), { code: '42501' });
  await accept(call);
  const a = await prepare(t.alice, call), b = await prepare(t.driver, call);
  assert.equal(a.identity, 'p0'); assert.equal(b.identity, 'p1'); assert.equal(a.room, 'sc-' + call);
  assert.equal(a.kind, 'video'); assert.ok(Date.parse(a.expiresAt) <= Date.now() + 20100);
  assert.ok(!/phone|cnic|email|displayName|token|actor/.test(JSON.stringify(a)));
  await assert.rejects(prepare(t.bob, call), { code: '42501' });
  await assert.rejects(prepare(t.otherCampus, call), { code: '42501' });
  assert.equal(await confirm(t.driver, a.ticketId), false);
  assert.equal(await confirm(t.alice, a.ticketId), true);
  assert.equal(await confirm(t.alice, a.ticketId), false);
}));
test('ending between preparation and issuance denies access and requeues a late room cleanup', () => fixture(async call => {
  await accept(call); const ticket = await prepare(t.alice, call); await end(call);
  const before = (await db.query('select revision from sathchalo_private.call_cleanup where call_id=$1', [call])).rows[0].revision;
  assert.equal(await confirm(t.alice, ticket.ticketId), false);
  const after = (await db.query('select revision from sathchalo_private.call_cleanup where call_id=$1', [call])).rows[0].revision;
  assert.equal(Number(after), Number(before) + 1);
}));
test('stale tickets, scheduler loss, blocks and campus changes fail closed', async () => {
  for (const change of ['ticket', 'scheduler', 'block', 'campus']) await fixture(async (call, booking) => {
    await accept(call); const ticket = await prepare(t.alice, call);
    if (change === 'ticket') await db.query("update sathchalo_private.call_tickets set created_at=created_at-interval '25 seconds',expires_at=expires_at-interval '25 seconds' where id=$1", [ticket.ticketId]);
    if (change === 'scheduler') await db.exec("update sathchalo_private.media_control set scheduler_last_tick=clock_timestamp()-interval '16 seconds'");
    if (change === 'block') await api(t.driver, 'select public.set_chat_block($1,$2,true) result', [booking, id(800)]);
    if (change === 'campus') await db.query('update public.profiles set campus_id=$1 where id=$2', [t.campus2, t.alice]);
    if (change === 'campus') await assert.rejects(confirm(t.alice, ticket.ticketId), { code: '42501' });
    else assert.equal(await confirm(t.alice, ticket.ticketId), false);
  });
});
test('ticket issuance is capped without granting clients direct server access', () => fixture(async call => {
  await accept(call);
  for (let n = 0; n < 12; n++) await prepare(t.alice, call);
  await assert.rejects(prepare(t.alice, call), { code: '54000' });
  for (const role of ['anon', 'authenticated']) {
    await assert.rejects(api(t.alice, 'select public.prepare_call_ticket($1,$2) result', [t.alice, call], role), { code: '42501' });
    await assert.rejects(api(t.alice, 'select public.claim_call_work($1) result', [key], role), { code: '42501' });
  }
  await assert.rejects(server('select * from sathchalo_private.call_tickets'), { code: '42501' });
}));
test('worker requires its own key and permits one expiring lease; failed work cannot refresh health', () => fixture(async () => {
  await assert.rejects(claim('cd'.repeat(32)), { code: '42501' });
  const a = await claim(), b = await claim(); assert.ok(a.lease); assert.equal(b.lease, null);
  assert.equal(await finish(id(900)), false);
  await db.exec("update sathchalo_private.media_control set worker_last_success=clock_timestamp()-interval '5 seconds'");
  assert.equal(await finish(a.lease, false), true);
  assert.equal((await db.query("select worker_last_success<clock_timestamp()-interval '4 seconds' old from sathchalo_private.media_control")).rows[0].old, true);
  const c = await claim(); await db.exec("update sathchalo_private.media_control set worker_lease_until=clock_timestamp()-interval '1 second'");
  assert.equal(await finish(c.lease), false);
}));
test('provider observations track both participants and retire a disconnected accepted session', () => fixture(async call => {
  await accept(call); let work = await claim();
  assert.equal(work.jobs[0].cleanup, false);
  assert.equal(await record(work.lease, call, null, ['p0', 'p1']), true); await finish(work.lease);
  assert.ok((await db.query('select connected_at from public.calls where id=$1', [call])).rows[0].connected_at);
  work = await claim(); assert.equal(await record(work.lease, call, null, ['p0']), true); await finish(work.lease);
  assert.equal((await db.query('select status from public.calls where id=$1', [call])).rows[0].status, 'ended');
}));
test('cleanup acknowledgments are revision-bound and repeat beyond refreshed token lifetime', () => fixture(async call => {
  await accept(call); await end(call); const work = await claim(); const job = work.jobs[0];
  assert.equal(job.cleanup, true); assert.equal(job.room, 'sc-' + call);
  assert.equal(await record(work.lease, call, String(Number(job.revision) + 1)), false);
  assert.equal(await record(work.lease, call, job.revision), true);
  let q = (await db.query('select * from sathchalo_private.call_cleanup where call_id=$1', [call])).rows[0];
  assert.equal(q.completed_at, null);
  assert.equal(await finish(work.lease), true); assert.equal((await claim()).jobs.length, 0);
  await db.exec('update sathchalo_private.media_control set worker_lease=null,worker_lease_until=null');
  await db.query("update public.calls set created_at=created_at-interval '13 minutes',accepted_at=accepted_at-interval '13 minutes',connected_at=null,ended_at=ended_at-interval '13 minutes' where id=$1", [call]);
  await db.exec("update sathchalo_private.call_cleanup set available_at=clock_timestamp()");
  const last = await claim(); assert.equal(await record(last.lease, call, last.jobs[0].revision), true);
  q = (await db.query('select * from sathchalo_private.call_cleanup where call_id=$1', [call])).rows[0];
  assert.ok(q.completed_at);
}));
test('worker leaves cleanup headroom within the five-minute cap and retires unattended joining', () => fixture(async call => {
  await accept(call);
  await db.query("update public.calls set created_at=clock_timestamp()-interval '290 seconds',accepted_at=clock_timestamp()-interval '280 seconds',deadline=clock_timestamp()+interval '20 seconds' where id=$1", [call]);
  const work = await claim(); assert.equal(work.jobs[0].cleanup, true);
  assert.equal((await db.query('select end_reason from public.calls where id=$1', [call])).rows[0].end_reason, 'limit');
}));
test('waking the worker cannot forge a successful heartbeat or enable the service', () => fixture(async () => {
  await db.exec('update sathchalo_private.media_control set enabled=false,worker_last_success=null');
  await server('select public.warm_call_worker() result');
  const row = (await db.query('select enabled,worker_last_success,wake_until>clock_timestamp() wake from sathchalo_private.media_control')).rows[0];
  assert.deepEqual(row, { enabled: false, worker_last_success: null, wake: true });
}));
test('expired dispatch proofs cannot claim or acknowledge cleanup work', () => fixture(async () => {
  const work = await claim();
  await db.exec("update sathchalo_private.media_control set worker_key_expires_at=clock_timestamp()-interval '1 second'");
  await assert.rejects(claim(), { code: '42501' });
  await assert.rejects(finish(work.lease), { code: '42501' });
}));
test('the global pilot cap and unattended-join timeout are enforced independently of client behavior', () => fixture(async (call, booking) => {
  await db.query("insert into public.calls(booking_id,caller_id,callee_id,kind,status,created_at,deadline) values($1,$2,$3,'voice','ringing',statement_timestamp(),statement_timestamp()+interval '20 seconds')",
    [booking, t.bob, t.pending]);
  await db.exec('savepoint global_cap');
  await assert.rejects(db.query("insert into public.calls(booking_id,caller_id,callee_id,kind,status,created_at,deadline) values($1,$2,$3,'voice','ringing',statement_timestamp(),statement_timestamp()+interval '20 seconds')",
    [booking, t.otherCampus, t.outsider]), { code: '54000' });
  await db.exec('rollback to savepoint global_cap;release savepoint global_cap');
  await accept(call);
  await db.query("update public.calls set created_at=created_at-interval '25 seconds',accepted_at=accepted_at-interval '25 seconds',deadline=deadline-interval '25 seconds' where id=$1", [call]);
  const work = await claim();
  assert.equal(await record(work.lease, call, null, []), true);
  assert.equal((await db.query('select status from public.calls where id=$1', [call])).rows[0].status, 'ended');
}));
