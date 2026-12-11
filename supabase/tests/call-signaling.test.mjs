import assert from 'node:assert/strict';
import { before, after, test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';
import { schemaSQL, fixtureSQL, ids as t, id } from './booking-fixture.mjs';
const db = new PGlite(); before(async () => db.exec(await schemaSQL())); after(() => db.close());
async function api(user, sql, args = [], role = 'authenticated') {
  await db.exec('savepoint operation');
  try {
    await db.exec('set local role ' + role); await db.query("select set_config('request.jwt.claim.sub',$1,true)", [user ?? '']);
    const result = (await db.query(sql, args)).rows[0]?.result; await db.exec('reset role;release savepoint operation'); return result;
  } catch (e) { await db.exec('rollback to savepoint operation;release savepoint operation'); throw e; }
}
async function fixture(run, ready = true) {
  await db.exec('begin');
  try {
    await db.exec(fixtureSQL());
    if (ready) await db.exec('update sathchalo_private.media_control set enabled=true,worker_last_success=clock_timestamp(),scheduler_last_tick=clock_timestamp()');
    const b = await api(t.alice, 'select public.request_booking($1,$2,$3) result', [id(100), t.ride, t.pickup]); await run(b.bookingId);
  } finally { await db.exec('rollback'); }
}
const request = (booking, user = t.alice, op = id(500), kind = 'voice') => api(user, 'select public.request_call($1,$2,$3) result', [booking, op, kind]);
const answer = (call, user = t.driver, accept = true, op = id(600)) => api(user, 'select public.respond_to_call($1,$2,$3) result', [call, op, accept]);
const end = (call, user = t.alice, op = id(700)) => api(user, 'select public.end_call($1,$2) result', [call, op]);
const list = (user = t.alice, active = true) => api(user, 'select public.list_my_calls($1,25) result', [active]);
const count = async table => Number((await db.query('select count(*) n from ' + table)).rows[0].n);

test('call signaling defaults closed until the private cleanup worker is enabled and healthy', () => fixture(async booking => {
  assert.deepEqual(await api(t.alice, 'select public.get_call_availability($1) result', [booking]), { available: false });
  await assert.rejects(request(booking), { code: '55000' }); assert.equal(await count('public.calls'), 0);
}, false));
test('only the derived recipient can accept; participants receive minimal DTOs without admission credentials', () => fixture(async booking => {
  const c = await request(booking); assert.equal(c.status, 'ringing'); assert.equal(c.incoming, false);
  const incoming = (await list(t.driver))[0]; assert.equal(incoming.incoming, true); assert.equal(incoming.callId, c.callId);
  assert.ok(!/callerId|calleeId|phone|email|cnic|room|token/.test(JSON.stringify(c)));
  await assert.rejects(answer(c.callId, t.alice), { code: '42501' }); await assert.rejects(answer(c.callId, t.bob), { code: '42501' });
  const accepted = await answer(c.callId); assert.equal(accepted.status, 'accepted');
  assert.equal(Date.parse(accepted.deadline) - Date.parse(accepted.acceptedAt), 300000);
}));
test('exact request and acceptance retries use one invitation and cannot resurrect an ended call', () => fixture(async booking => {
  const c = await request(booking); assert.equal((await request(booking)).callId, c.callId);
  await assert.rejects(request(booking, t.alice, id(500), 'video'), { code: '23505' });
  await answer(c.callId); await answer(c.callId); await end(c.callId);
  assert.equal((await answer(c.callId)).status, 'ended'); assert.equal((await request(booking)).status, 'ended');
  assert.equal(await count('public.calls'), 1); assert.equal((await db.query('select invitations from sathchalo_private.media_control')).rows[0].invitations, 1);
  assert.equal(await count('sathchalo_private.call_cleanup'), 1);
}));
test('unknown write reconciliation is owner-bound and returns current terminal state without repeating the action', () => fixture(async booking => {
  const c = await request(booking); await end(c.callId);
  const receipt = await api(t.alice, 'select public.resolve_call_operation($1) result', [id(500)]);
  assert.equal(receipt.callId, c.callId); assert.equal(receipt.status, 'cancelled');
  assert.equal(await api(t.driver, 'select public.resolve_call_operation($1) result', [id(500)]), null);
  assert.equal(await count('public.calls'), 1); assert.equal(await count('sathchalo_private.call_operations'), 2);
}));
test('decline and caller cancellation are terminal, while another live call makes both participants busy', () => fixture(async booking => {
  const c = await request(booking); await assert.rejects(request(booking, t.driver, id(501)), { code: '55000' });
  assert.equal((await answer(c.callId, t.driver, false)).status, 'declined');
  await assert.rejects(answer(c.callId, t.driver, true, id(601)), { code: '55000' });
  const next = await request(booking, t.driver, id(502), 'video'); assert.equal((await end(next.callId, t.driver, id(701))).status, 'cancelled');
}));
test('ring expiry and five-minute database deadlines retire calls and enqueue private provider cleanup', () => fixture(async booking => {
  const c = await request(booking);
  await db.query("update public.calls set created_at=clock_timestamp()-interval '25 seconds',deadline=clock_timestamp()-interval '5 seconds' where id=$1", [c.callId]);
  assert.deepEqual(await list(), []); assert.equal((await list(t.alice, false))[0].status, 'missed');
  const next = await request(booking, t.alice, id(501)); await answer(next.callId, t.driver, true, id(601));
  await db.query("update public.calls set created_at=clock_timestamp()-interval '10 minutes',accepted_at=clock_timestamp()-interval '6 minutes',deadline=clock_timestamp()-interval '1 minute' where id=$1", [next.callId]);
  assert.deepEqual(await list(), []); assert.equal((await list(t.alice, false)).find(c => c.callId === next.callId).status, 'ended'); assert.equal(await count('sathchalo_private.call_cleanup'), 2);
}));
test('block, suspension and trip start revoke active calls; unblocking never reactivates them', () => fixture(async booking => {
  const c = await request(booking); await answer(c.callId);
  await api(t.driver, 'select public.set_chat_block($1,$2,true) result', [booking, id(800)]);
  assert.equal((await list(t.alice, false))[0].status, 'revoked');
  await api(t.driver, 'select public.set_chat_block($1,$2,false) result', [booking, id(801)]);
  assert.deepEqual(await list(), []);
  const second = await request(booking, t.alice, id(501));
  await db.query("update public.profiles set verification_status='suspended' where id=$1", [t.alice]);
  assert.equal((await list(t.driver, false))[0].status, 'revoked'); await assert.rejects(answer(second.callId), { code: '42501' });
  assert.equal((await end(second.callId)).status, 'revoked');
}));
test('confirmed active trips deny driver and passenger call initiation, while text remains separate', () => fixture(async booking => {
  const c = await request(booking); await answer(c.callId);
  await api(t.driver, 'select public.accept_booking($1,$2) result', [id(200), booking]);
  await api(t.driver, 'select public.start_ride($1,$2) result', [id(201), t.ride]);
  assert.equal((await list(t.alice, false))[0].status, 'revoked');
  await assert.rejects(request(booking, t.alice, id(501)), { code: '42501' });
  await assert.rejects(request(booking, t.driver, id(502)), { code: '42501' });
}));
test('vehicle and worker-health loss revoke calls without granting ordinary API roles control access', () => fixture(async booking => {
  await request(booking);
  await db.exec("update sathchalo_private.media_control set worker_last_success=clock_timestamp()-interval '16 seconds'");
  assert.deepEqual(await list(), []); assert.equal((await list(t.driver, false))[0].endReason, 'unavailable');
  await db.exec('update sathchalo_private.media_control set worker_last_success=clock_timestamp()');
  await request(booking, t.alice, id(501)); await db.query("update public.vehicles set status='suspended' where id=$1", [t.car]);
  assert.deepEqual(await list(), []); assert.equal((await list(t.driver, false))[0].status, 'revoked');
}));
test('campus deactivation and licence expiry retire calls through the authoritative source triggers', async () => {
  for (const source of ['campus', 'licence']) await fixture(async booking => {
    const c = await request(booking); await answer(c.callId);
    if (source === 'campus') await db.query('update public.campuses set is_active=false where id=$1', [t.campus]);
    else await db.query("update public.driver_credentials set expires_on=current_date-1 where user_id=$1", [t.driver]);
    assert.equal((await db.query('select status from public.calls where id=$1', [c.callId])).rows[0].status, 'revoked');
    assert.equal(await count('sathchalo_private.call_cleanup'), 1);
  });
});
test('invitation allowance and spam limits cannot be bypassed with a different operation ID', () => fixture(async booking => {
  await db.exec('update sathchalo_private.media_control set invitations=60'); await assert.rejects(request(booking), { code: '54000' });
  await db.exec('update sathchalo_private.media_control set invitations=0');
  for (let i = 0; i < 3; i++) { const c = await request(booking, t.alice, id(500 + i)); await end(c.callId, t.alice, id(700 + i)); }
  await assert.rejects(request(booking, t.alice, id(503)), { code: '54000' }); assert.equal(await count('public.calls'), 3);
}));
test('cross-campus actors, ordinary table access and anonymous/service API invocation are denied', () => fixture(async booking => {
  const c = await request(booking);
  for (const user of [t.bob, t.otherCampus, t.outsider, t.pending]) await assert.rejects(request(booking, user), { code: '42501' });
  await db.query('update public.profiles set campus_id=$1 where id=$2', [t.campus2, t.alice]);
  assert.deepEqual(await list(), []); assert.equal((await list(t.driver, false))[0].displayName, 'Student');
  for (const role of ['anon', 'authenticated', 'service_role']) {
    for (const table of ['public.calls', 'sathchalo_private.call_operations', 'sathchalo_private.media_control', 'sathchalo_private.call_cleanup']) {
      await assert.rejects(api(t.alice, 'select * from ' + table, [], role), { code: '42501' });
    }
  }
  for (const role of ['anon', 'service_role']) await assert.rejects(api(t.alice, 'select public.list_my_calls() result', [], role), { code: '42501' });
  await assert.rejects(answer(c.callId, t.bob), { code: '42501' });
}));
