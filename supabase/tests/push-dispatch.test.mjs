import assert from 'node:assert/strict';
import { before, after, test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';
import { schemaSQL, fixtureSQL, ids as t, id } from './booking-fixture.mjs';
const db=new PGlite();before(async()=>db.exec(await schemaSQL()));after(()=>db.close());
const key='cd'.repeat(32),token=n=>'synthetic_fcm_dispatch_token_'+String(n).padStart(16,'0');
async function api(user,sql,args=[],role='authenticated'){
  await db.exec('savepoint operation');
  try{await db.exec('set local role '+role);await db.query("select set_config('request.jwt.claim.sub',$1,true)",[user??'']);
    const result=(await db.query(sql,args)).rows[0]?.result;await db.exec('reset role;release savepoint operation');return result;
  }catch(error){await db.exec('rollback to savepoint operation;release savepoint operation');throw error;}
}
const service=(name,args=[])=>api(null,'select public.'+name+'('+args.map((_,i)=>'$'+(i+1)).join(',')+') result',args,'service_role');
const arm=()=>db.query("update sathchalo_private.push_control set worker_key_hash=sha256(convert_to($1,'UTF8')),worker_key_expires_at=clock_timestamp()+interval '30 seconds'",[key]);
const claim=async()=>{await arm();return service('claim_push_work',[key]);};
const prepare=(work,job,device=job.devices[0])=>service('prepare_push_delivery',[key,work.lease,job.notificationId,job.revision,device]);
const record=(work,job,device,delivery,outcome)=>service('record_push_delivery',[key,work.lease,job.notificationId,job.revision,device,delivery?.tokenHash??null,outcome]);
const finish=(work,success=true)=>service('finish_push_work',[key,work.lease,success]);
async function fixture(run){await db.exec('begin');try{await db.exec(fixtureSQL());await db.exec('update sathchalo_private.push_control set enabled=true');
  const booking=await api(t.alice,'select public.request_booking($1,$2,$3) result',[id(100),t.ride,t.pickup]);await run(booking.bookingId);
}finally{await db.exec('rollback');}}
const device=(owner=t.driver,proof=id(601),value=token(1))=>api(owner,'select public.register_push_device($1,$2) result',[proof,value]);

test('push dispatch proof is service-only, expiring and consumed for one callback-bound lease',()=>fixture(async()=>{
  await arm();for(const role of ['anon','authenticated'])await assert.rejects(api(t.driver,'select public.claim_push_work($1) result',[key],role),{code:'42501'});
  await assert.rejects(service('claim_push_work',['ef'.repeat(32)]),{code:'42501'});
  const work=await claim();assert.match(work.lease,/^[0-9a-f-]{36}$/);assert.deepEqual(work.jobs,[]);
  assert.equal(await service('verify_push_worker_key',[key]),false);await assert.rejects(service('claim_push_work',[key]),{code:'42501'});
  assert.equal(await service('finish_push_work',[key,id(999),true]),false);assert.equal(await finish(work),true);
}));

test('one owner notification reaches only its current registered devices with minimal service contracts',()=>fixture(async()=>{
  await device();await device(t.driver,id(602),token(2));const work=await claim();assert.equal(work.jobs.length,1);
  const job=work.jobs[0];assert.deepEqual(Object.keys(job).sort(),['devices','notificationId','revision']);assert.equal(job.devices.length,2);
  for(const d of job.devices){const delivery=await prepare(work,job,d);assert.deepEqual(Object.keys(delivery).sort(),['token','tokenHash','ttl','urgent']);
    assert.equal(delivery.urgent,false);assert.equal(delivery.ttl,60);assert.equal(await record(work,job,d,delivery,'sent'),true);}
  assert.equal((await db.query('select dispatched_at is not null done from sathchalo_private.notification_outbox')).rows[0].done,true);
  assert.equal(await finish(work),true);
}));

test('partial retries never resend an already successful device and use bounded backoff',()=>fixture(async()=>{
  await device();await device(t.driver,id(602),token(2));const work=await claim(),job=work.jobs[0];
  const a=await prepare(work,job,job.devices[0]),b=await prepare(work,job,job.devices[1]);
  await record(work,job,job.devices[0],a,'sent');await record(work,job,job.devices[1],b,'retry');await finish(work);
  assert.equal((await claim()).jobs.length,0);
  await db.exec("update sathchalo_private.push_control set worker_lease=null,worker_lease_until=null;update sathchalo_private.push_deliveries set available_at=clock_timestamp()-interval '1 second';update sathchalo_private.notification_outbox set available_at=clock_timestamp()-interval '1 second'");
  const next=await claim();assert.equal(next.jobs[0].devices.length,1);assert.equal(next.jobs[0].devices[0],job.devices[1]);
}));

test('a delayed invalid-token response cannot disable an installation transferred to another account',()=>fixture(async()=>{
  await device();const work=await claim(),job=work.jobs[0],delivery=await prepare(work,job);
  await device(t.alice);assert.equal(await record(work,job,job.devices[0],delivery,'unregistered'),true);
  const row=(await db.query('select user_id,enabled,token from sathchalo_private.push_devices')).rows[0];
  assert.equal(row.user_id,t.alice);assert.equal(row.enabled,true);assert.equal(row.token,token(1));
}));

test('token rotation, opt-out and campus changes are rechecked immediately before sending',()=>fixture(async()=>{
  await device();const work=await claim(),job=work.jobs[0];await api(t.driver,'select public.unregister_push_device($1) result',[id(601)]);
  assert.equal(await prepare(work,job),null);await record(work,job,job.devices[0],null,'skip');await finish(work);
  await device();await db.exec('update sathchalo_private.notification_outbox set dispatched_at=null,attempts=0');
  await db.query('update public.profiles set campus_id=$1 where id=$2',[t.campus2,t.driver]);assert.equal((await claim()).jobs.length,0);
}));

test('a newer message revision cannot be acknowledged or erased by an older worker',()=>fixture(async booking=>{
  await device();await api(t.alice,'select public.send_chat_message($1,$2,$3) result',[booking,id(501),'Synthetic update one']);
  const work=await claim();const ids=(await db.query("select id from public.notifications where type='message_received'")).rows[0].id;
  const job=work.jobs.find(j=>j.notificationId===ids),delivery=await prepare(work,job);
  await api(t.alice,'select public.send_chat_message($1,$2,$3) result',[booking,id(502),'Synthetic update two']);
  assert.equal(await record(work,job,job.devices[0],delivery,'sent'),false);
  const row=(await db.query('select revision,dispatched_at from sathchalo_private.notification_outbox where notification_id=$1',[ids])).rows[0];
  assert.equal(row.revision,2);assert.equal(row.dispatched_at,null);
}));

test('read or expired notifications are skipped and pilot budget exhaustion keeps in-app data',()=>fixture(async()=>{
  await device();await db.exec("update public.notifications set created_at=clock_timestamp()-interval '2 hours'");
  assert.deepEqual((await claim()).jobs,[]);assert.equal((await db.query('select count(*) n from public.notifications')).rows[0].n,1);
  await db.exec("update sathchalo_private.push_control set worker_lease=null,worker_lease_until=null,dispatch_count=1600");
  assert.deepEqual(await api(t.driver,'select public.get_push_setup($1) result',[id(601)]),{available:false,registered:false});
}));

test('incoming call alert expires on acceptance and never authorizes background media',()=>fixture(async booking=>{
  await device();await db.exec("update sathchalo_private.media_control set enabled=true,scheduler_job_id=1,worker_secret_id=gen_random_uuid(),worker_last_success=clock_timestamp(),scheduler_last_tick=clock_timestamp()");
  const call=await api(t.alice,'select public.request_call($1,$2,$3) result',[booking,id(801),'video']);
  const work=await claim(),n=(await db.query("select id from public.notifications where type='incoming_call'")).rows[0].id;
  const job=work.jobs.find(j=>j.notificationId===n),delivery=await prepare(work,job);assert.equal(delivery.urgent,true);assert.ok(delivery.ttl<=15&&delivery.ttl>=2);
  await api(t.driver,'select public.respond_to_call($1,$2,$3) result',[call.callId,id(802),true]);
  assert.equal(await prepare(work,job),null);assert.equal((await db.query('select count(*) n from sathchalo_private.call_tickets')).rows[0].n,0);
}));

test('failed workers release authority and old callbacks cannot complete fresh work',()=>fixture(async()=>{
  await device();const work=await claim(),job=work.jobs[0],delivery=await prepare(work,job);assert.equal(await finish(work,false),true);
  await assert.rejects(record(work,job,job.devices[0],delivery,'sent'),{code:'42501'});
  assert.equal((await db.query('select status from sathchalo_private.push_deliveries')).rows[0].status,'pending');
  for(const role of ['anon','authenticated','service_role'])await assert.rejects(api(t.driver,'select count(*) result from sathchalo_private.push_deliveries',[],role),{code:'42501'});
}));
