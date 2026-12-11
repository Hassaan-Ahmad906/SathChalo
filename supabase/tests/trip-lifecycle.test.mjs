import assert from 'node:assert/strict';
import { before,after,test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';
import { schemaSQL,fixtureSQL,ids as t,id } from './booking-fixture.mjs';
const db=new PGlite();before(async()=>db.exec(await schemaSQL()));after(()=>db.close());
async function fixture(run){await db.exec('begin');try{await db.exec(fixtureSQL());await run();}finally{await db.exec('rollback');}}
async function guard(run){await db.exec('savepoint op');try{const result=await run();await db.exec('release savepoint op');return result;}catch(e){await db.exec('rollback to savepoint op;release savepoint op');throw e;}}
async function api(user,sql,params=[],role='authenticated'){return guard(async()=>{assert.ok(['anon','authenticated','service_role'].includes(role));await db.exec(`set local role ${role}`);await db.query("select set_config('request.jwt.claim.sub',$1,true)",[user??'']);try{return(await db.query(sql,params)).rows[0]?.result;}finally{await db.exec('reset role').catch(()=>{});}});}
const request=(user=t.alice,op=id(100))=>api(user,'select public.request_booking($1,$2,$3) result',[op,t.ride,t.pickup]);
const accept=booking=>api(t.driver,'select public.accept_booking($1,$2) result',[id(200),booking]);
const trip=(action,user=t.driver,op=id(300),ride=t.ride)=>{assert.ok(['start','complete','cancel'].includes(action));return api(user,`select public.${action}_ride($1,$2) result`,[op,ride]);};
const detail=(user=t.alice,ride=t.ride)=>api(user,'select public.get_ride($1) result',[ride]);
const list=(user=t.alice,history=false,limit=50)=>api(user,'select public.list_my_trips($1,$2) result',[history,limit]);
const resolve=(user,op,kind)=>api(user,'select public.resolve_ride_operation($1,$2) result',[op,kind]);
const count=async(table,where='true')=>(await db.query(`select count(*)::int n from ${table} where ${where}`)).rows[0].n;

test('driver cancellation closes active requests, restores the ride bound and queues committed participant events once',()=>fixture(async()=>{
  const a=await request();await request(t.bob);await accept(a.bookingId);
  assert.equal((await trip('cancel')).status,'cancelled');assert.equal(await count('public.bookings',"status='cancelled'"),2);
  assert.equal((await detail(t.driver)).seatsRemaining,1);assert.equal(await count('public.notifications',"type='ride_cancelled'"),4);
  assert.equal((await trip('cancel')).status,'cancelled');await trip('cancel',t.driver,id(301));
  assert.equal(await count('public.audit_logs',"action='ride.cancelled'"),1);assert.equal(await count('public.notifications',"type='ride_cancelled'"),4);
}));
test('start expires pending requests and sends distinct events without consuming another confirmed seat; complete preserves utilization',()=>fixture(async()=>{
  const a=await request();await request(t.bob);await accept(a.bookingId);
  assert.equal((await trip('start')).status,'in_progress');assert.equal(await count('public.bookings',"status='expired'"),1);
  assert.equal(await count('public.notifications',"type='ride_started'"),2);assert.equal(await count('public.notifications',"type='booking_confirmed'"),2);
  assert.equal((await detail()).seatsRemaining,0);
  assert.equal((await trip('complete',t.driver,id(301))).status,'completed');assert.equal(await count('public.bookings',"status='completed'"),1);
  const d=await detail();assert.ok(d.startedAt);assert.ok(Date.parse(d.completedAt)>=Date.parse(d.startedAt));assert.equal(d.seatsRemaining,0);
  assert.equal(await count('public.notifications',"type='ride_completed'"),2);assert.equal((await list(t.alice,true))[0].bookingStatus,'completed');
}));
test('trip actions are original-driver-only; invalid transitions, missing IDs and changed-operation targets fail',()=>fixture(async()=>{
  for(const user of [t.alice,t.bob,t.otherCampus,t.outsider,null])for(const action of ['start','complete','cancel'])await assert.rejects(trip(action,user),{code:'42501'});
  await assert.rejects(trip('complete'),{code:'55000'});await assert.rejects(trip('start',t.driver,null),{code:'22023'});
  await trip('start');await assert.rejects(trip('cancel',t.driver,id(301)),{code:'55000'});
  await assert.rejects(trip('complete',t.driver,id(300)),{code:'23505'});await assert.rejects(trip('start',t.driver,id(301)),{code:'55000'});
  await assert.rejects(trip('start',t.driver,id(300),t.ride2),{code:'23505'});
  await trip('complete',t.driver,id(301));assert.equal((await trip('start')).status,'completed');
  assert.equal((await trip('complete',t.driver,id(301))).status,'completed');
}));
test('start rechecks confirmed passenger, tenant, vehicle and licence; expired owners can close existing trips',()=>fixture(async()=>{
  const a=await request();await accept(a.bookingId);
  for(const sql of ["update public.profiles set verification_status='suspended' where id='"+t.alice+"'",
    "update public.profiles set campus_id='"+t.campus2+"' where id='"+t.alice+"'",
    "update public.driver_credentials set status='revoked'","update public.vehicles set status='revoked'",
    "update public.profiles set verification_valid_until=clock_timestamp()+interval '1 hour' where id='"+t.alice+"'"]){
    await db.exec('savepoint restricted');await db.exec(sql);await assert.rejects(trip('start'),{code:'42501'});await db.exec('rollback to savepoint restricted;release savepoint restricted');
  }
  await trip('start');await db.exec("update public.driver_credentials set status='revoked'");assert.equal((await trip('complete',t.driver,id(301))).status,'completed');
}));
test('notification failure rolls back the entire cancellation and its seat/booking/audit/receipt changes',()=>fixture(async()=>{
  const a=await request();await accept(a.bookingId);await db.exec('alter table sathchalo_private.notification_outbox add constraint synthetic_failure check(attempts<0) not valid');
  await assert.rejects(trip('cancel'),{code:'23514'});assert.equal((await detail()).status,'open');assert.equal((await detail()).seatsRemaining,0);
  assert.equal(await count('public.bookings',"status='confirmed'"),1);assert.equal(await count('sathchalo_private.ride_operations'),0);
  assert.equal(await count('public.notifications'),3);
}));
test('visitor, passenger and driver detail views expose separate bounded DTOs with no identity/contact/other passenger list',()=>fixture(async()=>{
  const a=await request();await request(t.bob);const visitor=await detail(t.pending).catch(e=>e.code);assert.equal(visitor,'42501');
  await assert.rejects(detail(t.otherCampus),{code:'42501'});await assert.rejects(detail(t.outsider),{code:'42501'});
  assert.equal((await detail(t.alice)).bookings.length,1);assert.equal((await detail(t.driver)).bookings.length,2);
  assert.equal((await detail(t.driver)).bookings.find(b=>b.id===a.bookingId).displayName,'Synthetic alice');
  const dto=await detail(t.alice);assert.deepEqual(Object.keys(dto.vehicle).sort(),['color','model','type']);
  assert.deepEqual(Object.keys(dto.pickupPoints[0]).sort(),['id','label','sequence']);
  assert.deepEqual(Object.keys(dto.bookings[0]).sort(),['id','status','pickupId','agreedContribution','displayName'].sort());
  assert.ok(!/email|phone|studentNo|licence|plate|latitude|longitude|passengerId|driverId/.test(JSON.stringify(dto)));
  await db.query("update public.profiles set campus_id=$1 where id=$2",[t.campus2,t.alice]);
  assert.equal((await detail(t.driver)).bookings.find(b=>b.id===a.bookingId).displayName,'Student');
  assert.equal((await detail(t.alice)).bookings.length,1);
}));
test('trip lists separate active/history per booking, retain own cancellation history and reject foreign access/invalid bounds',()=>fixture(async()=>{
  const a=await request();assert.equal((await list()).length,1);assert.equal((await list(t.driver)).length,2);assert.deepEqual(await list(t.bob),[]);
  await api(t.alice,'select public.cancel_booking($1,$2) result',[id(201),a.bookingId]);await request(t.alice,id(101));
  assert.equal((await list()).length,1);assert.equal((await list(t.alice,true)).length,1);
  assert.equal((await list(t.alice,true))[0].bookingStatus,'cancelled');
  for(const limit of [0,51,null])await assert.rejects(list(t.alice,false,limit),{code:'22023'});await assert.rejects(list(null),{code:'42501'});
}));
test('operation resolution is owner-scoped, kind-specific and reports current status without retrying a decision',()=>fixture(async()=>{
  const a=await request();assert.equal((await resolve(t.alice,id(100),'booking')).bookingId,a.bookingId);
  assert.equal(await resolve(t.bob,id(100),'booking'),null);assert.equal(await resolve(t.alice,id(100),'trip'),null);
  await trip('cancel');assert.equal((await resolve(t.alice,id(100),'booking')).status,'cancelled');
  assert.equal((await resolve(t.driver,id(300),'trip')).status,'cancelled');assert.equal(await resolve(t.alice,id(300),'trip'),null);
  await assert.rejects(resolve(t.alice,id(100),'other'),{code:'22023'});
}));
test('anonymous/service roles and direct private operation access stay denied; trip-time constraints reject malformed state',()=>fixture(async()=>{
  for(const role of ['anon','service_role'])for(const[sql,args]of [['select public.get_ride($1) result',[t.ride]],['select public.list_my_trips(false,50) result',[]],
    ['select public.start_ride($1,$2) result',[id(300),t.ride]],['select public.complete_ride($1,$2) result',[id(300),t.ride]],
    ['select public.cancel_ride($1,$2) result',[id(300),t.ride]],['select public.resolve_ride_operation($1,$2) result',[id(100),'booking']]])
    await assert.rejects(api(t.driver,sql,args,role),{code:'42501'});
  await assert.rejects(api(t.driver,'select * from sathchalo_private.ride_operations'),{code:'42501'});
  await assert.rejects(guard(()=>db.exec("update public.rides set status='completed'")),{code:'23514'});
  await assert.rejects(guard(()=>db.exec("update public.rides set status='in_progress'")),{code:'23514'});
}));
