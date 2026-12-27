// Real independent PostgreSQL connections in a NEW disposable local container.
// No host ports, network, host mounts, Supabase URL or real credentials/data.
import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';
import { fixtureSQL, schemaSQL, ids as t, id } from '../supabase/tests/booking-fixture.mjs';
const docker=process.platform==='win32'?'docker.exe':'docker';
const image='postgres:17.12-alpine@sha256:f9cf3e1f0066f0eb0c48707d864f0ac5941e9ff454a072077d97a4d278d07d73';
let container;
const filter=process.argv[2]??'';assert.match(filter,/^[a-z_]*$/);
function command(args,input,timeout=20000){
  return new Promise((resolve,reject)=>{
    const child=spawn(docker,args,{stdio:['pipe','pipe','pipe'],windowsHide:true});
    let stdout='',stderr='';const timer=setTimeout(()=>child.kill(),timeout);
    child.stdout.on('data',value=>{stdout+=value;if(stdout.length>4e6)child.kill();});
    child.stderr.on('data',value=>{stderr+=value;if(stderr.length>4e6)child.kill();});
    child.once('error',()=>{clearTimeout(timer);reject(new Error('Local Docker command could not start.'));});
    child.once('close',code=>{
      clearTimeout(timer);
      if(code===0)resolve(stdout.trim());
      else{const error=new Error('Local PostgreSQL test command failed.');error.code=stderr.match(/ERROR:\s+([0-9A-Z]{5}):/)?.[1]??'DOCKER';reject(error);}
    });
    child.stdin.on('error',()=>{});child.stdin.end(input);
  });
}
function sql(text){
  assert.match(container,/^[0-9a-f]{64}$/);
  return command(['exec','--interactive',container,'psql','-X','--quiet','--no-align','--tuples-only',
    '--set=ON_ERROR_STOP=1','--set=VERBOSITY=verbose','--username=postgres','--dbname=postgres'],text);
}
function session(name,user,body,hold=false){
  assert.match(name,/^sc-[a-z-]+$/);if(user!==null)assert.match(user,/^[0-9a-f-]{36}$/);
  return sql(`begin;set local application_name='${name}';set local statement_timeout='12s';
    ${user?`set local role authenticated;select set_config('request.jwt.claim.sub','${user}',true);`:''}
    ${body};${hold?'select pg_sleep(4);':''}commit;`);
}
async function observed(name,expected){
  for(let attempt=0;attempt<18;attempt++){
    const value=JSON.parse(await sql(`select coalesce((select json_build_object('pid',pid,'event',wait_event,'kind',wait_event_type,
      'blockers',pg_blocking_pids(pid)) from pg_stat_activity where application_name='${name}'),'{}'::json);`));
    if(expected(value))return value;
    await delay(60);
  }
  throw new Error('The expected independent PostgreSQL lock overlap was not observed.');
}
async function overlap(first,second){
  // Attach handlers immediately: a failing concurrent command must not become
  // an unhandled rejection before the other connection finishes.
  const a=first().then(value=>({value}),error=>({error}));
  const active=await observed('sc-race-a',value=>value.event==='PgSleep');
  const b=second().then(value=>({value}),error=>({error}));
  const blocked=await observed('sc-race-b',value=>value.kind==='Lock'&&value.blockers.includes(active.pid));
  assert.notEqual(active.pid,blocked.pid);
  return Promise.all([a,b]);
}
async function reset(){await sql(`truncate auth.users,public.universities cascade;${fixtureSQL()}`);}
function requestSQL(user,operation,ride=t.ride,pickup=t.pickup){
  return session('sc-setup',user,`select public.request_booking('${operation}','${ride}','${pickup}')`);
}
async function requested(user,operation,ride=t.ride,pickup=t.pickup){
  const output=await requestSQL(user,operation,ride,pickup);return JSON.parse(output.split('\n').find(line=>line.startsWith('{'))).bookingId;
}
const change=(action,operation,booking)=>`select public.${action}_booking('${operation}','${booking}')`;
async function snapshot(){
  return JSON.parse(await sql(`select json_build_object('remaining',(select seats_remaining from public.rides where id='${t.ride}'),
    'remaining2',(select seats_remaining from public.rides where id='${t.ride2}'),
    'confirmed',(select count(*) from public.bookings where status='confirmed'),
    'pending',(select count(*) from public.bookings where status='pending'),
    'cancelled',(select count(*) from public.bookings where status='cancelled'),
    'expired',(select count(*) from public.bookings where status='expired'),
    'completed',(select count(*) from public.bookings where status='completed'),
    'rideStatus',(select status from public.rides where id='${t.ride}'),
    'completionAudits',(select count(*) from public.audit_logs where action='ride.completed'),
    'confirmationAudits',(select count(*) from public.audit_logs where action='booking.confirmed'),
    'cancellationAudits',(select count(*) from public.audit_logs where action='booking.cancelled'),
    'notifications',(select count(*) from public.notifications),'outbox',(select count(*) from sathchalo_private.notification_outbox));`));
}
function success(result){assert.equal(result.error,undefined);}
function denied(result,code){assert.equal(result.error?.code,code);}
const parsed=value=>JSON.parse(value.split('\n').find(line=>line.startsWith('{')));
let passed=0;
async function check(name,run){if(filter&&!name.includes(filter))return;await reset();await run();passed++;console.log(JSON.stringify({test:name,passed:true,independentConnections:true,blockingObserved:true}));}
try{
  container=await command(['run','--detach','--rm','--network','none','--read-only','--label','pk.edu.sathchalo.test=booking-races',
    '--memory','512m','--cpus','1','--pids-limit','128',
    '--tmpfs','/var/lib/postgresql/data:rw,size=268435456','--tmpfs','/var/run/postgresql:rw','--tmpfs','/tmp:rw',
    '--env','POSTGRES_HOST_AUTH_METHOD=trust',image,'-c','shared_buffers=32MB','-c','max_connections=20'],undefined,60000);
  assert.match(container,/^[0-9a-f]{64}$/);
  let ready=false;
  for(let attempt=0;attempt<40;attempt++){
    // initdb briefly starts a Unix-socket-only server before restarting it.
    // Wait for the final TCP listener inside the network-isolated container.
    try{await command(['exec',container,'pg_isready','--host=127.0.0.1','--port=5432','--username=postgres'],undefined,3000);ready=true;break;}catch{await delay(200);}
  }
  assert.ok(ready,'Disposable PostgreSQL did not become ready.');
  await sql(await schemaSQL());
  async function googleReady(){
    await sql("delete from sathchalo_private.google_signup_reservations;delete from sathchalo_private.email_signup_admissions;update sathchalo_private.email_auth_control set enabled=false;update sathchalo_private.google_auth_control set enabled=true;");
    for(let n=950;n<972;n++)await sql("insert into auth.users(id,email) values('"+id(n)+"','pilot"+n+"@synthetic.edu.pk')");
    assert.equal(Number(await sql('select count(*) from auth.users')),29);
  }
  const googleSignup=user=>"set local role supabase_auth_admin;select public.before_university_google_user_created('"+JSON.stringify({user:{id:user,email:'student@synthetic.edu.pk',app_metadata:{provider:'google'}}})+"'::jsonb)";
  const emailSignup=user=>"set local role supabase_auth_admin;select public.before_university_google_user_created('"+JSON.stringify({user:{id:user,email:'student@synthetic.edu.pk',app_metadata:{provider:'email'}}})+"'::jsonb)";
  await check('mixed_google_email_reservations_share_the_final_pilot_slot',async()=>{
    await googleReady();await sql('update sathchalo_private.email_auth_control set enabled=true');
    const results=await overlap(()=>session('sc-race-a',null,emailSignup(id(980)),true),()=>session('sc-race-b',null,googleSignup(id(981))));
    results.forEach(success);assert.deepEqual(parsed(results[0].value),{});assert.equal(parsed(results[1].value).error.http_code,403);
    assert.equal(Number(await sql('select count(*) from sathchalo_private.google_signup_reservations')),1);
  });
  await check('mixed_google_first_blocks_email_without_leaving_an_admission',async()=>{
    await googleReady();await sql('update sathchalo_private.email_auth_control set enabled=true');
    const results=await overlap(()=>session('sc-race-a',null,googleSignup(id(980)),true),()=>session('sc-race-b',null,emailSignup(id(981))));
    results.forEach(success);assert.deepEqual(parsed(results[0].value),{});assert.equal(parsed(results[1].value).error.http_code,403);
    assert.equal(Number(await sql('select count(*) from sathchalo_private.email_signup_admissions')),0);
  });
  await check('mixed_email_retry_consumes_one_reservation_and_one_admission',async()=>{
    await googleReady();await sql('update sathchalo_private.email_auth_control set enabled=true');
    const body=emailSignup(id(980));const results=await overlap(()=>session('sc-race-a',null,body,true),()=>session('sc-race-b',null,body));
    results.forEach(success);for(const result of results)assert.deepEqual(parsed(result.value),{});
    assert.equal(Number(await sql('select count(*) from sathchalo_private.google_signup_reservations')),1);
    assert.equal(Number(await sql('select count(*) from sathchalo_private.email_signup_admissions')),1);
  });
  await check('google_concurrent_signup_reservations_cannot_exceed_pilot_capacity',async()=>{
    await googleReady();const results=await overlap(()=>session('sc-race-a',null,googleSignup(id(980)),true),()=>session('sc-race-b',null,googleSignup(id(981))));
    results.forEach(success);assert.deepEqual(parsed(results[0].value),{});assert.equal(parsed(results[1].value).error.http_code,403);
    assert.equal(Number(await sql('select count(*) from sathchalo_private.google_signup_reservations')),1);
  });
  await check('google_exact_signup_retry_reserves_one_pilot_slot',async()=>{
    await googleReady();const body=googleSignup(id(980));const results=await overlap(()=>session('sc-race-a',null,body,true),()=>session('sc-race-b',null,body));
    results.forEach(success);for(const result of results)assert.deepEqual(parsed(result.value),{});
    assert.equal(Number(await sql('select count(*) from sathchalo_private.google_signup_reservations')),1);
  });
  await check('concurrent_final_seat_acceptance',async()=>{
    const a=await requested(t.alice,id(100)),b=await requested(t.bob,id(100));
    const results=await overlap(()=>session('sc-race-a',t.driver,change('accept',id(200),a),true),()=>session('sc-race-b',t.driver,change('accept',id(201),b)));
    success(results[0]);denied(results[1],'P0001');const state=await snapshot();
    assert.equal(state.remaining,0);assert.equal(state.confirmed,1);assert.equal(state.pending,1);
    assert.equal(state.confirmationAudits,1);assert.equal(state.notifications,4);assert.equal(state.outbox,4);
  });
  await check('concurrent_identical_acceptance_retry',async()=>{
    const a=await requested(t.alice,id(100));
    const results=await overlap(()=>session('sc-race-a',t.driver,change('accept',id(200),a),true),()=>session('sc-race-b',t.driver,change('accept',id(200),a)));
    results.forEach(success);const state=await snapshot();assert.equal(state.remaining,0);assert.equal(state.confirmed,1);
    assert.equal(state.confirmationAudits,1);assert.equal(state.notifications,3);assert.equal(state.outbox,3);
  });
  await check('concurrent_cancellation_releases_once',async()=>{
    const a=await requested(t.alice,id(100));await session('sc-setup',t.driver,change('accept',id(200),a));
    const results=await overlap(()=>session('sc-race-a',t.alice,change('cancel',id(300),a),true),()=>session('sc-race-b',t.alice,change('cancel',id(301),a)));
    results.forEach(success);const state=await snapshot();assert.equal(state.remaining,1);assert.equal(state.cancelled,1);
    assert.equal(state.cancellationAudits,1);assert.equal(state.notifications,5);assert.equal(state.outbox,5);
  });
  await check('concurrent_duplicate_passenger_requests',async()=>{
    const body=operation=>`select public.request_booking('${operation}','${t.ride}','${t.pickup}')`;
    const results=await overlap(()=>session('sc-race-a',t.alice,body(id(100)),true),()=>session('sc-race-b',t.alice,body(id(101))));
    success(results[0]);denied(results[1],'23505');const state=await snapshot();assert.equal(state.remaining,1);assert.equal(state.pending,1);assert.equal(state.notifications,1);
  });
  await check('cross_ride_operation_conflict_rolls_back_seat_and_events',async()=>{
    const a=await requested(t.alice,id(100)),b=await requested(t.bob,id(100),t.ride2,t.pickup2);
    const results=await overlap(()=>session('sc-race-a',t.driver,change('accept',id(200),a),true),()=>session('sc-race-b',t.driver,change('accept',id(200),b)));
    success(results[0]);denied(results[1],'23505');const state=await snapshot();assert.equal(state.remaining,0);assert.equal(state.remaining2,1);
    assert.equal(state.confirmed,1);assert.equal(state.pending,1);assert.equal(state.confirmationAudits,1);assert.equal(state.notifications,4);assert.equal(state.outbox,4);
  });
  await check('concurrent_revocation_blocks_new_acceptance',async()=>{
    const a=await requested(t.alice,id(100));
    const results=await overlap(()=>session('sc-race-a',null,`update public.profiles set verification_status='suspended' where id='${t.alice}'`,true),()=>session('sc-race-b',t.driver,change('accept',id(200),a)));
    success(results[0]);denied(results[1],'42501');const state=await snapshot();assert.equal(state.remaining,1);assert.equal(state.confirmed,0);assert.equal(state.pending,1);assert.equal(state.notifications,1);
  });
  await check('acceptance_then_waiting_cancellation_has_no_lost_seat',async()=>{
    const a=await requested(t.alice,id(100));
    const results=await overlap(()=>session('sc-race-a',t.driver,change('accept',id(200),a),true),()=>session('sc-race-b',t.alice,change('cancel',id(300),a)));
    results.forEach(success);const state=await snapshot();assert.equal(state.remaining,1);assert.equal(state.confirmed,0);assert.equal(state.cancelled,1);
    assert.equal(state.confirmationAudits,1);assert.equal(state.cancellationAudits,1);assert.equal(state.notifications,5);assert.equal(state.outbox,5);
  });
  const trip=(action,operation)=>`select public.${action}_ride('${operation}','${t.ride}')`;
  await check('acceptance_then_driver_cancel_all_is_atomic',async()=>{
    const a=await requested(t.alice,id(100));
    const results=await overlap(()=>session('sc-race-a',t.driver,change('accept',id(200),a),true),()=>session('sc-race-b',t.driver,trip('cancel',id(300))));
    results.forEach(success);const state=await snapshot();assert.equal(state.rideStatus,'cancelled');assert.equal(state.remaining,1);
    assert.equal(state.confirmed,0);assert.equal(state.cancelled,1);assert.equal(state.notifications,5);assert.equal(state.outbox,5);
  });
  await check('driver_cancel_all_prevents_waiting_acceptance',async()=>{
    const a=await requested(t.alice,id(100));
    const results=await overlap(()=>session('sc-race-a',t.driver,trip('cancel',id(300)),true),()=>session('sc-race-b',t.driver,change('accept',id(200),a)));
    success(results[0]);denied(results[1],'55000');const state=await snapshot();assert.equal(state.rideStatus,'cancelled');assert.equal(state.remaining,1);
    assert.equal(state.confirmed,0);assert.equal(state.cancelled,1);assert.equal(state.notifications,3);assert.equal(state.outbox,3);
  });
  await check('trip_start_expires_pending_before_waiting_acceptance',async()=>{
    const a=await requested(t.alice,id(100));
    const results=await overlap(()=>session('sc-race-a',t.driver,trip('start',id(300)),true),()=>session('sc-race-b',t.driver,change('accept',id(200),a)));
    success(results[0]);denied(results[1],'55000');const state=await snapshot();assert.equal(state.rideStatus,'in_progress');assert.equal(state.remaining,1);
    assert.equal(state.expired,1);assert.equal(state.confirmed,0);assert.equal(state.notifications,3);assert.equal(state.outbox,3);
  });
  await check('concurrent_trip_completion_retry_notifies_once',async()=>{
    const a=await requested(t.alice,id(100));await session('sc-setup',t.driver,change('accept',id(200),a));await session('sc-setup',t.driver,trip('start',id(300)));
    const results=await overlap(()=>session('sc-race-a',t.driver,trip('complete',id(301)),true),()=>session('sc-race-b',t.driver,trip('complete',id(301))));
    results.forEach(success);const state=await snapshot();assert.equal(state.rideStatus,'completed');assert.equal(state.remaining,0);
    assert.equal(state.completed,1);assert.equal(state.completionAudits,1);assert.equal(state.notifications,7);assert.equal(state.outbox,7);
  });
  await check('concurrent_driver_cancel_all_notifies_once',async()=>{
    await requested(t.alice,id(100));
    const results=await overlap(()=>session('sc-race-a',t.driver,trip('cancel',id(300)),true),()=>session('sc-race-b',t.driver,trip('cancel',id(301))));
    results.forEach(success);const state=await snapshot();assert.equal(state.rideStatus,'cancelled');assert.equal(state.remaining,1);
    assert.equal(state.cancelled,1);assert.equal(state.notifications,3);assert.equal(state.outbox,3);
  });
  const chatSend=(booking,client=id(500))=>"select public.send_chat_message('"+booking+"','"+client+"','Meet at the public test entrance')";
  await check('concurrent_chat_exact_retry_persists_once',async()=>{
    const b=await requested(t.alice,id(100));
    const results=await overlap(()=>session('sc-race-a',t.alice,chatSend(b),true),()=>session('sc-race-b',t.alice,chatSend(b)));
    results.forEach(success);assert.equal(Number(await sql('select count(*) from public.messages')),1);
    assert.equal(Number(await sql("select count(*) from public.notifications where type='message_received'")),1);
  });
  await check('committed_block_denies_waiting_message',async()=>{
    const b=await requested(t.alice,id(100));
    const results=await overlap(()=>session('sc-race-a',t.driver,"select public.set_chat_block('"+b+"','"+id(600)+"',true)",true),()=>session('sc-race-b',t.alice,chatSend(b)));
    success(results[0]);denied(results[1],'42501');assert.equal(Number(await sql('select count(*) from public.messages')),0);
  });
  await check('committed_booking_cancel_denies_waiting_message',async()=>{
    const b=await requested(t.alice,id(100));
    const results=await overlap(()=>session('sc-race-a',t.alice,change('cancel',id(300),b),true),()=>session('sc-race-b',t.alice,chatSend(b)));
    success(results[0]);denied(results[1],'42501');assert.equal(Number(await sql('select count(*) from public.messages')),0);
  });
  await check('committed_revocation_denies_waiting_message_read',async()=>{
    const b=await requested(t.alice,id(100));await session('sc-setup',t.alice,chatSend(b));
    const results=await overlap(()=>session('sc-race-a',null,"update public.profiles set verification_status='suspended' where id='"+t.alice+"'",true),
      ()=>session('sc-race-b',t.alice,"select public.list_chat_messages('"+b+"',0,50)"));
    success(results[0]);denied(results[1],'42501');
  });
  await check('read_cursor_does_not_hide_waiting_new_message',async()=>{
    const b=await requested(t.alice,id(100));await session('sc-setup',t.alice,chatSend(b));
    const seq=await sql("select max(seq) from public.messages where booking_id='"+b+"'");
    const results=await overlap(()=>session('sc-race-a',t.driver,"select public.mark_chat_read('"+b+"',"+seq+")",true),()=>session('sc-race-b',t.alice,chatSend(b,id(501))));
    results.forEach(success);
    const output=await session('sc-setup',t.driver,"select public.get_chat_context('"+b+"')");
    const result=JSON.parse(output.split('\n').find(line=>line.startsWith('{')));assert.equal(result.unread,1);
    assert.equal(Number(await sql("select count(*) from public.notifications where type='message_received' and read_at is null")),1);
  });
  await check('stale_notification_ack_cannot_hide_committed_new_message',async()=>{
    const b=await requested(t.alice,id(100));await session('sc-setup',t.alice,chatSend(b));
    const notification=await sql("select id from public.notifications where type='message_received'");
    const results=await overlap(()=>session('sc-race-a',t.alice,chatSend(b,id(501)),true),
      ()=>session('sc-race-b',t.driver,"select public.read_notification('"+notification+"',1)"));
    results.forEach(success);const result=JSON.parse(results[1].value.split('\n').find(line=>line.startsWith('{')));
    assert.equal(result.changed,true);assert.equal(result.read,false);
    assert.equal(Number(await sql("select count(*) from public.notifications where type='message_received' and read_at is null")),1);
  });
  const callingReady=()=>sql('update sathchalo_private.media_control set enabled=true,worker_last_success=clock_timestamp(),scheduler_last_tick=clock_timestamp()');
  const callRequest=(booking,operation)=>"select public.request_call('"+booking+"','"+operation+"','voice')";
  await check('simultaneous_opposite_callers_create_one_invitation',async()=>{
    const b=await requested(t.alice,id(100)),other=await requested(t.alice,id(101),t.ride2,t.pickup2);await callingReady();
    const results=await overlap(()=>session('sc-race-a',t.alice,callRequest(b,id(500)),true),
      ()=>session('sc-race-b',t.driver,callRequest(other,id(501))));
    success(results[0]);denied(results[1],'55000');assert.equal(Number(await sql('select count(*) from public.calls')),1);
  });
  await check('committed_block_prevents_waiting_call_acceptance',async()=>{
    const b=await requested(t.alice,id(100));await callingReady();await session('sc-setup',t.alice,callRequest(b,id(500)));
    const c=await sql('select id from public.calls');
    const results=await overlap(()=>session('sc-race-a',t.driver,"select public.set_chat_block('"+b+"','"+id(800)+"',true)",true),
      ()=>session('sc-race-b',t.driver,"select public.respond_to_call('"+c+"','"+id(600)+"',true)"));
    success(results[0]);denied(results[1],'55000');assert.equal(await sql('select status from public.calls'),'revoked');
    assert.equal(Number(await sql('select count(*) from sathchalo_private.call_cleanup')),1);
  });
  await check('concurrent_call_acceptance_retry_uses_one_receipt',async()=>{
    const b=await requested(t.alice,id(100));await callingReady();await session('sc-setup',t.alice,callRequest(b,id(500)));
    const c=await sql('select id from public.calls'),accept="select public.respond_to_call('"+c+"','"+id(600)+"',true)";
    const results=await overlap(()=>session('sc-race-a',t.driver,accept,true),()=>session('sc-race-b',t.driver,accept));
    results.forEach(success);assert.equal(await sql('select status from public.calls'),'accepted');
    assert.equal(Number(await sql("select count(*) from sathchalo_private.call_operations where action='respond'")),1);
  });
  await check('committed_call_end_denies_waiting_ticket_confirmation',async()=>{
    const b=await requested(t.alice,id(100));await callingReady();await session('sc-setup',t.alice,callRequest(b,id(500)));
    const c=await sql('select id from public.calls');
    await session('sc-setup',t.driver,"select public.respond_to_call('"+c+"','"+id(600)+"',true)");
    const ticket=JSON.parse(await sql("select public.prepare_call_ticket('"+t.alice+"','"+c+"')")).ticketId;
    const results=await overlap(
      ()=>session('sc-race-a',t.alice,"select public.end_call('"+c+"','"+id(700)+"')",true),
      ()=>session('sc-race-b',null,"set local role service_role;select public.confirm_call_ticket('"+t.alice+"','"+ticket+"')"));
    results.forEach(success);assert.equal(results[1].value.trim(),'f');
    assert.equal(Number(await sql('select count(*) from sathchalo_private.call_tickets where issued_at is not null')),0);
    assert.equal(await sql('select status from public.calls'),'ended');
  });
  await check('concurrent_cleanup_claims_grant_only_one_live_worker_lease',async()=>{
    const proof='ab'.repeat(32);
    await sql("update sathchalo_private.media_control set worker_key_hash=sha256(convert_to('"+proof+"','UTF8')),worker_key_expires_at=clock_timestamp()+interval '30 seconds',worker_lease=null,worker_lease_until=null");
    const body="set local role service_role;select public.claim_call_work('"+proof+"')";
    const results=await overlap(()=>session('sc-race-a',null,body,true),()=>session('sc-race-b',null,body));
    results.forEach(success);
    const first=JSON.parse(results[0].value.split('\n').find(line=>line.startsWith('{')));
    const second=JSON.parse(results[1].value.split('\n').find(line=>line.startsWith('{')));
    assert.match(first.lease,/^[0-9a-f-]{36}$/);assert.equal(second.lease,null);
  });
  await check('push_account_transfer_is_atomic_for_one_installation',async()=>{
    await sql('update sathchalo_private.push_control set enabled=true');
    const body="select public.register_push_device('"+id(601)+"','synthetic_fcm_device_token_0000000000000001')";
    const results=await overlap(()=>session('sc-race-a',t.alice,body,true),()=>session('sc-race-b',t.bob,body));
    results.forEach(success);
    assert.equal(Number(await sql('select count(*) from sathchalo_private.push_devices')),1);
    assert.equal(await sql('select user_id from sathchalo_private.push_devices'),t.bob);
    await session('sc-setup',t.alice,"select public.unregister_push_device('"+id(601)+"')");
    assert.equal(await sql('select enabled from sathchalo_private.push_devices'),'t');
  });
  await check('push_token_cannot_be_claimed_by_two_installations',async()=>{
    await sql('update sathchalo_private.push_control set enabled=true');
    const body=proof=>"select public.register_push_device('"+proof+"','synthetic_fcm_device_token_0000000000000001')";
    const results=await overlap(()=>session('sc-race-a',t.alice,body(id(601)),true),()=>session('sc-race-b',t.bob,body(id(602))));
    success(results[0]);denied(results[1],'42501');
    assert.equal(Number(await sql('select count(*) from sathchalo_private.push_devices')),1);
    assert.equal(await sql('select user_id from sathchalo_private.push_devices'),t.alice);
  });
  await check('push_two_device_limit_holds_under_competing_registrations',async()=>{
    await sql('update sathchalo_private.push_control set enabled=true');
    const body=n=>"select public.register_push_device('"+id(600+n)+"','synthetic_fcm_device_token_000000000000000"+n+"')";
    await session('sc-setup',t.alice,body(1));
    const results=await overlap(()=>session('sc-race-a',t.alice,body(2),true),()=>session('sc-race-b',t.alice,body(3)));
    success(results[0]);denied(results[1],'54000');
    assert.equal(Number(await sql('select count(*) from sathchalo_private.push_devices where enabled')),2);
  });
  const pushProof='cd'.repeat(32);
  async function pushReady(){
    await requested(t.alice,id(100));
    await sql("update sathchalo_private.push_control set enabled=true,worker_lease=null,worker_lease_until=null,worker_key_hash=sha256(convert_to('"+pushProof+"','UTF8')),worker_key_expires_at=clock_timestamp()+interval '30 seconds'");
    await session('sc-setup',t.driver,"select public.register_push_device('"+id(601)+"','synthetic_fcm_dispatch_token_0000000000000001')");
  }
  await check('push_single_use_dispatch_proof_serializes_concurrent_claims',async()=>{
    await pushReady();const body="set local role service_role;select public.claim_push_work('"+pushProof+"')";
    const results=await overlap(()=>session('sc-race-a',null,body,true),()=>session('sc-race-b',null,body));
    success(results[0]);denied(results[1],'42501');assert.equal(parsed(results[0].value).jobs.length,1);
  });
  await check('push_device_preparation_cannot_lease_the_same_delivery_twice',async()=>{
    await pushReady();const work=parsed(await session('sc-setup',null,"set local role service_role;select public.claim_push_work('"+pushProof+"')")),job=work.jobs[0];
    const body="set local role service_role;select public.prepare_push_delivery('"+pushProof+"','"+work.lease+"','"+job.notificationId+"',"+job.revision+",'"+job.devices[0]+"')";
    const results=await overlap(()=>session('sc-race-a',null,body,true),()=>session('sc-race-b',null,body));
    results.forEach(success);assert.equal(parsed(results[0].value).urgent,false);assert.equal(results[1].value.trim(),'');
    assert.equal(Number(await sql('select max(attempts) from sathchalo_private.push_deliveries')),1);
  });
  await check('push_opt_out_committed_during_preparation_prevents_a_send',async()=>{
    await pushReady();const work=parsed(await session('sc-setup',null,"set local role service_role;select public.claim_push_work('"+pushProof+"')")),job=work.jobs[0];
    const results=await overlap(()=>session('sc-race-a',t.driver,"select public.unregister_push_device('"+id(601)+"')",true),
      ()=>session('sc-race-b',null,"set local role service_role;select public.prepare_push_delivery('"+pushProof+"','"+work.lease+"','"+job.notificationId+"',"+job.revision+",'"+job.devices[0]+"')"));
    results.forEach(success);assert.equal(results[1].value.trim(),'');
    assert.equal(Number(await sql('select max(attempts) from sathchalo_private.push_deliveries')),0);
  });
  async function feedbackReady(){
    const b=await requested(t.alice,id(100));await session('sc-setup',t.driver,change('accept',id(200),b));
    await session('sc-setup',t.driver,"select public.start_ride('"+id(300)+"','"+t.ride+"');select public.complete_ride('"+id(301)+"','"+t.ride+"')");return b;
  }
  const rating=(b,op=id(500),score=5)=>"select public.submit_rating('"+b+"','"+op+"',"+score+",null)";
  await check('feedback_exact_retry_records_one_rating_and_audit',async()=>{
    const b=await feedbackReady(),body=rating(b);
    const results=await overlap(()=>session('sc-race-a',t.alice,body,true),()=>session('sc-race-b',t.alice,body));results.forEach(success);
    assert.equal(Number(await sql('select count(*) from public.ratings')),1);
    assert.equal(Number(await sql("select count(*) from public.audit_logs where action='feedback.rating_submitted'")),1);
  });
  await check('feedback_distinct_operations_cannot_rate_one_booking_twice',async()=>{
    const b=await feedbackReady();const results=await overlap(()=>session('sc-race-a',t.alice,rating(b),true),()=>session('sc-race-b',t.alice,rating(b,id(501),1)));
    success(results[0]);denied(results[1],'23505');assert.equal(Number(await sql('select score from public.ratings')),5);
  });
  await check('feedback_duplicate_reports_cannot_create_two_moderation_cases',async()=>{
    const b=await requested(t.alice,id(100)),body=op=>"select public.submit_report('"+b+"','"+op+"','other','Synthetic moderation concern.')";
    const results=await overlap(()=>session('sc-race-a',t.alice,body(id(600)),true),()=>session('sc-race-b',t.alice,body(id(601))));
    success(results[0]);denied(results[1],'23505');assert.equal(Number(await sql('select count(*) from public.reports')),1);
  });
  async function staffReady(){
    await sql("insert into public.staff_assignments(user_id,role,university_id,campus_id) values('"+t.reviewer+"','university_admin','"+t.university+"','"+t.campus+"')");
    const b=await requested(t.alice,id(100));
    const response=parsed(await session('sc-setup',t.alice,"select public.submit_report('"+b+"','"+id(600)+"','other','Synthetic moderation concern.')"));return response.report.id;
  }
  const decision=(r,actor=t.reviewer,op=id(700),action='warn')=>"set local role service_role;select public.review_report('"+actor+"',true,'"+r+"','"+op+"','"+action+"','Synthetic campus review reason.')";
  await check('staff_exact_moderation_retry_records_one_decision',async()=>{
    const r=await staffReady(),body=decision(r);const results=await overlap(()=>session('sc-race-a',null,body,true),()=>session('sc-race-b',null,body));results.forEach(success);
    assert.equal(Number(await sql('select count(*) from sathchalo_private.moderation_decisions')),1);
    assert.equal(Number(await sql("select count(*) from public.audit_logs where action='moderation.warn'")),1);
  });
  await check('staff_competing_reviewers_cannot_apply_two_report_decisions',async()=>{
    const r=await staffReady(),other=id(902);
    await sql("insert into auth.users(id,email) values('"+other+"','otherstaff@example.test');insert into public.staff_assignments(user_id,role,university_id,campus_id) values('"+other+"','university_admin','"+t.university+"','"+t.campus+"')");
    const results=await overlap(()=>session('sc-race-a',null,decision(r),true),()=>session('sc-race-b',null,decision(r,other,id(701),'suspend')));
    success(results[0]);denied(results[1],'55000');assert.equal(await sql("select verification_status from public.profiles where id='"+t.driver+"'"),'verified');
  });
  await check('staff_assignment_revocation_denies_a_waiting_moderation_write',async()=>{
    const r=await staffReady();const results=await overlap(()=>session('sc-race-a',null,"update public.staff_assignments set is_active=false where user_id='"+t.reviewer+"'",true),()=>session('sc-race-b',null,decision(r)));
    success(results[0]);denied(results[1],'42501');assert.equal(await sql('select status from public.reports'),'open');
  });
  await check('staff_assignment_exact_retry_has_one_privilege_change_and_audit',async()=>{
    const actor=id(901),target=id(903),expiry=new Date(Date.now()+2*86400000).toISOString();
    await sql("alter table auth.users add column if not exists email_confirmed_at timestamptz default '2026-01-01';insert into auth.users(id,email) values('"+actor+"','sysadmin@example.test'),('"+target+"','newstaff@example.test');insert into public.staff_assignments(user_id,role) values('"+actor+"','system_admin')");
    const body="set local role service_role;select public.set_campus_staff('"+actor+"',true,'"+id(850)+"','"+target+"','coordinator','"+t.campus+"',true,'"+expiry+"','Synthetic staff provisioning reason.')";
    const results=await overlap(()=>session('sc-race-a',null,body,true),()=>session('sc-race-b',null,body));results.forEach(success);
    assert.equal(Number(await sql('select count(*) from sathchalo_private.staff_role_operations')),1);
    assert.equal(Number(await sql("select count(*) from public.audit_logs where action='staff.assignment_changed'")),1);
  });
  async function retentionReady(){
    const request=id(940),proof='a'.repeat(64);
    await sql("delete from sathchalo_private.retention_jobs;update sathchalo_private.retention_control set enabled=true,lease=null,lease_until=null,proof_hash=sha256(convert_to('"+proof+"','UTF8')),proof_until=clock_timestamp()+interval '30 seconds';"+
      "insert into public.verification_requests(id,user_id,university_id,campus_id,status) values('"+request+"','"+t.alice+"','"+t.university+"','"+t.campus+"','verified');"+
      "insert into sathchalo_private.student_review_decisions(operation_id,request_id,reviewer_id,decision,checks,card_back_required,valid_until,reviewed_at,evidence_delete_after) values('"+id(941)+"','"+request+"','"+t.reviewer+"','verified','{}',false,'2099-01-01',now()-interval '31 days',now()-interval '1 day');"+
      "insert into sathchalo_private.verification_documents(request_id,kind,private_path,mime_type,file_size) values('"+request+"','cnic_front','"+request+"/cnic_front.jpg','image/jpeg',100)");
    return "set local role service_role;select public.claim_evidence_retention('"+proof+"')";
  }
  await check('retention_committed_hold_excludes_a_waiting_claim',async()=>{
    const claim=await retentionReady();const results=await overlap(()=>session('sc-race-a',null,'update sathchalo_private.student_review_decisions set retention_hold=true',true),()=>session('sc-race-b',null,claim));
    results.forEach(success);assert.equal(Number(await sql('select count(*) from sathchalo_private.retention_jobs')),0);
  });
  await check('retention_claim_serializes_a_later_hold_until_its_bounded_lease',async()=>{
    const claim=await retentionReady();const results=await overlap(()=>session('sc-race-a',null,claim,true),()=>session('sc-race-b',null,'update sathchalo_private.student_review_decisions set retention_hold=true'));
    success(results[0]);denied(results[1],'55000');assert.equal(Number(await sql('select count(*) from sathchalo_private.retention_jobs')),1);
  });
  async function locationReady(){
    await sql("update public.rides set departure_at=clock_timestamp()+interval '30 minutes' where id='"+t.ride+"'");
    const booking=await requested(t.alice,id(960));await session('sc-setup',t.driver,change('accept',id(961),booking));
    await session('sc-setup',t.driver,"select public.begin_trip_location('"+t.ride+"','"+id(970)+"');select public.update_trip_location('"+t.ride+"','"+id(970)+"',31.5,74.3,10,clock_timestamp())");
  }
  await check('location_stopped_lease_blocks_waiting_update',async()=>{
    await locationReady();const results=await overlap(()=>session('sc-race-a',t.driver,"select public.stop_trip_location('"+t.ride+"','"+id(970)+"')",true),()=>session('sc-race-b',t.driver,"select public.update_trip_location('"+t.ride+"','"+id(970)+"',31.5,74.3,10,clock_timestamp())"));
    success(results[0]);denied(results[1],'42501');assert.equal(Number(await sql('select count(*) from sathchalo_private.trip_locations')),0);
  });
  await check('location_new_session_survives_waiting_old_device_stop',async()=>{
    await locationReady();const results=await overlap(()=>session('sc-race-a',t.driver,"select public.begin_trip_location('"+t.ride+"','"+id(971)+"')",true),()=>session('sc-race-b',t.driver,"select public.stop_trip_location('"+t.ride+"','"+id(970)+"')"));
    results.forEach(success);assert.equal(await sql('select session_id from sathchalo_private.trip_locations'),id(971));
  });
  await check('location_completed_trip_denies_waiting_position_write',async()=>{
    await locationReady();await session('sc-setup',t.driver,"select public.start_ride('"+id(972)+"','"+t.ride+"')");
    const results=await overlap(()=>session('sc-race-a',t.driver,"select public.complete_ride('"+id(973)+"','"+t.ride+"')",true),()=>session('sc-race-b',t.driver,"select public.update_trip_location('"+t.ride+"','"+id(970)+"',31.5,74.3,10,clock_timestamp())"));
    success(results[0]);denied(results[1],'42501');assert.equal(Number(await sql('select count(*) from sathchalo_private.trip_locations')),0);
  });
  await check('map_route_final_daily_slot_serializes_competing_requests',async()=>{
    await sql("insert into sathchalo_private.map_route_budget(month,user_id,day,requests) values(date_trunc('month',now() at time zone 'UTC')::date,'"+t.alice+"',(now() at time zone 'UTC')::date,39)");
    const results=await overlap(()=>session('sc-race-a',t.alice,'select public.reserve_map_route()',true),()=>session('sc-race-b',t.alice,'select public.reserve_map_route()'));results.forEach(success);
    assert.equal(Number(await sql('select requests from sathchalo_private.map_route_budget')),40);
  });
  await check('map_service_final_global_slot_serializes_different_accounts',async()=>{
    await sql("insert into sathchalo_private.map_service_day values((clock_timestamp() at time zone 'UTC')::date,0,1799)");
    const call=user=>"set local role service_role;select public.reserve_map_service('"+user+"','route')";
    const results=await overlap(()=>session('sc-race-a',null,call(t.alice),true),()=>session('sc-race-b',null,call(t.bob)));results.forEach(success);
    assert.equal(Number(await sql('select routes from sathchalo_private.map_service_day')),1800);
    assert.equal(Number(await sql('select sum(routes) from sathchalo_private.map_service_user_day')),1);
  });
  async function sharedRouteReady(){
    const booking=await requested(t.alice,id(990));await session('sc-setup',t.driver,change('accept',id(991),booking));await session('sc-setup',t.driver,"select public.start_ride('"+id(992)+"','"+t.ride+"')");
    const points=[{latitude:31.5,longitude:74.3},{latitude:31.6,longitude:74.4}];await sql("insert into sathchalo_private.ride_route_plans values('"+t.ride+"','"+JSON.stringify({origin:points[0],destination:points[1],mode:'fastest'})+"')");return points;
  }
  await check('shared_route_initialization_serializes_two_participants',async()=>{
    await sharedRouteReady();const reserve=(who,request)=>"set local role service_role;select public.reserve_trip_route('"+who+"','"+t.ride+"','"+request+"')";
    const results=await overlap(()=>session('sc-race-a',null,reserve(t.driver,id(993)),true),()=>session('sc-race-b',null,reserve(t.alice,id(994))));results.forEach(success);assert.deepEqual(parsed(results[1].value),{pending:true});assert.equal(Number(await sql('select count(*) from sathchalo_private.trip_route_jobs')),1);
  });
  await check('shared_route_selection_waiting_on_completion_is_denied',async()=>{
    const points=await sharedRouteReady(),road=mode=>JSON.stringify({points,distanceKm:10,durationSeconds:600,mode,provider:'openrouteservice'});
    await session('sc-setup',null,"set local role service_role;select public.reserve_trip_route('"+t.driver+"','"+t.ride+"','"+id(995)+"');select public.commit_trip_route('"+t.driver+"','"+t.ride+"','"+id(995)+"','"+road('fastest')+"','"+road('shortest')+"')");
    const results=await overlap(()=>session('sc-race-a',t.driver,"select public.complete_ride('"+id(996)+"','"+t.ride+"')",true),()=>session('sc-race-b',t.driver,"select public.select_trip_route('"+t.ride+"',1,'shortest')"));success(results[0]);denied(results[1],'42501');assert.equal(Number(await sql('select count(*) from sathchalo_private.trip_routes')),0);
  });
  async function fallbackReady(){
    const admin=id(910),coord=id(911),request=id(912);
    await sql("alter table auth.users add column if not exists email_confirmed_at timestamptz default '2026-01-01';insert into auth.users(id,email) values('"+admin+"','fallbackadmin@example.test'),('"+coord+"','fallbackcoord@example.test');insert into public.staff_assignments(user_id,role,university_id,campus_id) values('"+admin+"','system_admin',null,null),('"+coord+"','coordinator','"+t.university+"','"+t.campus+"');insert into public.verification_requests(id,user_id,university_id,campus_id) values('"+request+"','"+t.pending+"','"+t.university+"','"+t.campus+"')");
    const appoint="set local role service_role;select public.set_campus_staff('"+admin+"',true,'"+id(913)+"','"+t.reviewer+"','university_admin','"+t.campus+"',true,'"+new Date(Date.now()+86400000).toISOString()+"','Synthetic reviewer appointment reason.')";
    const review="set local role service_role;select public.review_student_verification('"+id(914)+"','"+request+"','"+coord+"',true,'rejected','contact_reviewer','{}',null,null)";
    return {appoint,review,request};
  }
  await check('staff_fallback_waiting_on_reviewer_assignment_is_denied',async()=>{
    const f=await fallbackReady(),results=await overlap(()=>session('sc-race-a',null,f.appoint,true),()=>session('sc-race-b',null,f.review));success(results[0]);denied(results[1],'42501');assert.equal(await sql("select status from public.verification_requests where id='"+f.request+"'"),'pending');
  });
  await check('staff_fallback_decision_serializes_later_reviewer_appointment',async()=>{
    const f=await fallbackReady(),results=await overlap(()=>session('sc-race-a',null,f.review,true),()=>session('sc-race-b',null,f.appoint));results.forEach(success);assert.equal(await sql("select status from public.verification_requests where id='"+f.request+"'"),'rejected');assert.equal(Number(await sql("select count(*) from public.audit_logs where action='student_verification.fallback_used'")),1);
  });
  await check('staff_member_restriction_denies_waiting_seat_acceptance',async()=>{
    const actor=id(910);await sql("insert into auth.users(id,email)values('"+actor+"','membercoord@example.test');insert into public.staff_assignments(user_id,role,university_id,campus_id)values('"+actor+"','coordinator','"+t.university+"','"+t.campus+"')");const booking=await requested(t.alice,id(100));
    const restrict="set local role service_role;select public.control_campus_member('"+actor+"',true,'"+id(915)+"','"+t.alice+"','suspend','Synthetic account restriction reason.')";
    const results=await overlap(()=>session('sc-race-a',null,restrict,true),()=>session('sc-race-b',t.driver,change('accept',id(916),booking)));success(results[0]);denied(results[1],'42501');assert.equal(Number(await sql("select seats_remaining from public.rides where id='"+t.ride+"'")),1);
  });
  console.log(JSON.stringify({postgres:'17.12',passed,failed:0,filter:filter||'all',hostPorts:0,network:'none',syntheticOnly:true}));
}catch(error){
  console.error(JSON.stringify({passed,failed:true,code:error?.code??error?.name??'unknown',message:error?.code?'Local PostgreSQL test command failed.':error?.message}));process.exitCode=1;
}finally{
  if(container&&/^[0-9a-f]{64}$/.test(container)){
    try{await command(['rm','--force','--volumes',container]);console.log('Disposed only the test-owned PostgreSQL container and temporary data.');}
    catch{console.error('Test-owned container cleanup failed; remove the container labelled pk.edu.sathchalo.test=booking-races.');process.exitCode=1;}
  }
}
