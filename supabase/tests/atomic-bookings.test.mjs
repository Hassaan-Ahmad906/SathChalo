import assert from 'node:assert/strict';
import { before, after, test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';
import { fixtureSQL, schemaSQL, ids as t, id } from './booking-fixture.mjs';
const db=new PGlite();
before(async()=>db.exec(await schemaSQL()));
after(()=>db.close());
async function fixture(run){await db.exec('begin');try{await db.exec(fixtureSQL());await run();}finally{await db.exec('rollback');}}
async function guard(run){await db.exec('savepoint operation');try{const result=await run();await db.exec('release savepoint operation');return result;}catch(error){await db.exec('rollback to savepoint operation;release savepoint operation');throw error;}}
async function api(role,user,run){return guard(async()=>{
  assert.ok(['anon','authenticated','service_role'].includes(role));await db.exec(`set local role ${role}`);
  await db.query("select set_config('request.jwt.claim.sub',$1,true)",[user??'']);
  try{return await run();}finally{await db.exec('reset role').catch(()=>{});}
});}
async function request(user=t.alice,operation=id(100),ride=t.ride,pickup=t.pickup,role='authenticated'){
  return (await api(role,user,()=>db.query('select public.request_booking($1,$2,$3) result',[operation,ride,pickup]))).rows[0].result;
}
async function change(action,booking,user=t.driver,operation=id(200),role='authenticated'){
  assert.ok(['accept','reject','cancel'].includes(action));
  return (await api(role,user,()=>db.query(`select public.${action}_booking($1,$2) result`,[operation,booking]))).rows[0].result;
}
async function remaining(){return (await db.query('select seats_remaining from public.rides where id=$1',[t.ride])).rows[0].seats_remaining;}
async function count(table,where='true'){return (await db.query(`select count(*)::int n from ${table} where ${where}`)).rows[0].n;}

test('pending requests do not reserve seats; agreed PKR and selected public point come from the ride',()=>fixture(async()=>{
  const a=await request(),b=await request(t.bob);assert.equal(a.status,'pending');assert.equal(b.status,'pending');assert.equal(await remaining(),1);
  assert.deepEqual(Object.keys(a).sort(),['operationId','bookingId','rideId','status'].sort());
  const booking=(await db.query('select * from public.bookings where id=$1',[a.bookingId])).rows[0];
  assert.equal(booking.passenger_id,t.alice);assert.equal(booking.driver_id,t.driver);assert.equal(booking.pickup_id,t.pickup);assert.equal(booking.agreed_contribution,'125.50');
  assert.equal(await count('public.notifications'),2);assert.equal(await count('sathchalo_private.notification_outbox'),2);
}));

test('exact request retries deduplicate, changed pickup conflicts and new operations cannot duplicate active requests',()=>fixture(async()=>{
  const a=await request();assert.deepEqual(await request(),a);
  await db.query("insert into public.pickup_points(id,ride_id,label,sequence) values($1,$2,'Another public gate',2)",[id(53),t.ride]);
  await assert.rejects(request(t.alice,id(100),t.ride,id(53)),{code:'23505'});
  await assert.rejects(request(t.alice,id(101)),{code:'23505'});
  assert.equal(await count('public.bookings'),1);assert.equal(await count('public.audit_logs'),1);assert.equal(await count('public.notifications'),1);
}));

test('request requires current verified same-campus student and rejects self/foreign pickup/missing operation',()=>fixture(async()=>{
  for(const user of [t.pending,t.otherCampus,t.outsider,t.driver,null])await assert.rejects(request(user),{code:'42501'});
  await assert.rejects(request(t.alice,id(100),t.ride,t.pickup2),{code:'22023'});await assert.rejects(request(t.alice,null),{code:'22023'});
  await assert.rejects(request(t.alice,id(100),id(999)),{code:'42501'});
  assert.equal(await count('public.bookings'),0);
}));

test('acceptance confirms exactly one final seat; the other request stays pending with a clear full result',()=>fixture(async()=>{
  const a=await request(),b=await request(t.bob);
  assert.equal((await change('accept',a.bookingId)).status,'confirmed');assert.equal(await remaining(),0);
  await assert.rejects(change('accept',b.bookingId,t.driver,id(201)),{code:'P0001',message:'Ride full'});
  assert.equal(await count('public.bookings',"status='confirmed'"),1);assert.equal(await count('public.bookings',"status='pending'"),1);
  assert.equal(await count('public.notifications',"type='booking_confirmed'"),2);
  assert.equal((await db.query('select status from public.rides where id=$1',[t.ride])).rows[0].status,'open');
}));

test('accept/reject are original-driver-only and direct stranger actions fail without side effects',()=>fixture(async()=>{
  const a=await request();
  for(const user of [t.alice,t.bob,t.otherCampus,t.outsider,null])for(const action of ['accept','reject'])await assert.rejects(change(action,a.bookingId,user),{code:'42501'});
  await assert.rejects(change('cancel',a.bookingId,t.bob),{code:'42501'});assert.equal(await remaining(),1);
  assert.equal(await count('public.audit_logs'),1);
}));

test('acceptance and replay recheck revoked/expired students, driver/vehicle, capacity and matching campus',()=>fixture(async()=>{
  const a=await request();
  const restrictions=["update public.profiles set verification_status='suspended' where id='"+t.alice+"'",
    "update public.profiles set verification_status='suspended' where id='"+t.driver+"'",
    "update public.profiles set verification_valid_until=verified_at+interval '1 millisecond' where id='"+t.alice+"'",
    "update public.profiles set verification_valid_until=clock_timestamp()+interval '1 hour' where id='"+t.alice+"'",
    "update public.driver_credentials set status='revoked'","update public.vehicles set status='revoked'",
    "update public.driver_credentials set expires_on='2000-01-01'","update public.driver_credentials set approved_vehicle_types=array['motorcycle']",
    "update public.driver_credentials set expires_on=(clock_timestamp() at time zone 'Asia/Karachi')::date",
    "update public.profiles set verification_valid_until=clock_timestamp()+interval '1 hour' where id='"+t.driver+"'",
    'update public.campuses set is_active=false','update public.universities set is_active=false',
    "update public.profiles set campus_id='"+t.campus2+"' where id='"+t.alice+"'"];
  for(const sql of restrictions){await db.exec('savepoint restricted');await db.exec(sql);await assert.rejects(change('accept',a.bookingId),{code:'42501'});await db.exec('rollback to savepoint restricted;release savepoint restricted');}
  await change('accept',a.bookingId);await db.exec("update public.vehicles set status='revoked'");await assert.rejects(change('accept',a.bookingId),{code:'42501'});
  assert.equal(await remaining(),0);assert.equal(await count('public.notifications',"type='booking_confirmed'"),2);
}));

test('accept retries preserve the seat/event count; operation reuse for a different action/target is denied',()=>fixture(async()=>{
  const a=await request(),b=await request(t.bob);const result=await change('accept',a.bookingId);assert.deepEqual(await change('accept',a.bookingId),result);
  await assert.rejects(change('reject',a.bookingId),{code:'23505'});await assert.rejects(change('accept',b.bookingId),{code:'23505'});
  await assert.rejects(change('accept',a.bookingId,t.driver,id(201)),{code:'55000'});
  assert.equal(await remaining(),0);assert.equal(await count('public.audit_logs',"action='booking.confirmed'"),1);
}));

test('passenger confirmed cancellation restores once, repeat operations do not notify twice, and another request can take the seat',()=>fixture(async()=>{
  const a=await request(),b=await request(t.bob);await change('accept',a.bookingId);
  const cancelled=await change('cancel',a.bookingId,t.alice,id(300));assert.equal(cancelled.status,'cancelled');assert.equal(await remaining(),1);
  assert.deepEqual(await change('cancel',a.bookingId,t.alice,id(300)),cancelled);
  assert.equal((await change('cancel',a.bookingId,t.driver,id(301))).status,'cancelled');assert.equal(await remaining(),1);
  assert.equal(await count('public.notifications',"type='booking_cancelled'"),2);assert.equal(await count('public.audit_logs',"action='booking.cancelled'"),1);
  assert.equal((await change('accept',b.bookingId,t.driver,id(201))).status,'confirmed');assert.equal(await remaining(),0);
}));

test('cancelled request replay reports current status; rebooking requires a new operation and never changes old agreed contribution',()=>fixture(async()=>{
  const a=await request();await change('cancel',a.bookingId,t.alice,id(300));assert.equal((await request()).status,'cancelled');
  const b=await request(t.alice,id(101));assert.notEqual(b.bookingId,a.bookingId);assert.equal(b.status,'pending');
  assert.equal(await count('public.bookings'),2);assert.equal(await remaining(),1);
  assert.equal((await db.query('select agreed_contribution from public.bookings where id=$1',[a.bookingId])).rows[0].agreed_contribution,'125.50');
}));

test('reject and pending cancellation never release an unreserved seat; closed states cannot be approved',()=>fixture(async()=>{
  const a=await request(),b=await request(t.bob);
  assert.equal((await change('reject',a.bookingId)).status,'rejected');assert.equal(await remaining(),1);
  assert.equal((await change('reject',a.bookingId)).status,'rejected');
  await assert.rejects(change('accept',a.bookingId,t.driver,id(201)),{code:'55000'});
  await change('cancel',b.bookingId,t.bob,id(301));assert.equal(await remaining(),1);
  await assert.rejects(change('reject',b.bookingId,t.driver,id(202)),{code:'55000'});
}));

test('expired participants can withdraw/reject existing requests without gaining a seat or private details',()=>fixture(async()=>{
  const a=await request();await change('accept',a.bookingId);
  await db.query("update public.profiles set verification_status='suspended' where id=$1",[t.alice]);
  assert.equal((await change('cancel',a.bookingId,t.alice,id(300))).status,'cancelled');assert.equal(await remaining(),1);
  const b=await request(t.bob);await db.exec("update public.driver_credentials set status='revoked'");
  assert.equal((await change('reject',b.bookingId,t.driver,id(201))).status,'rejected');assert.equal(await remaining(),1);
}));

test('new requests/acceptance reject departed/closed rides and confirmed cancellation is pre-departure only',()=>fixture(async()=>{
  const a=await request();
  for(const sql of ["update public.rides set status='cancelled'","update public.rides set status='in_progress',started_at=clock_timestamp()","update public.rides set departure_at='2000-01-01'"]){
    await db.exec('savepoint closed');await db.exec(sql);
    await assert.rejects(request(t.bob),{code:'55000'});await assert.rejects(change('accept',a.bookingId),{code:'55000'});
    await db.exec('rollback to savepoint closed;release savepoint closed');
  }
  await change('accept',a.bookingId);await db.exec("update public.rides set departure_at='2000-01-01'");
  await assert.rejects(change('cancel',a.bookingId,t.alice,id(300)),{code:'55000'});assert.equal(await remaining(),0);
}));

test('notification reads isolate recipients; all booking/receipt/outbox writes and private helpers are denied to API roles',()=>fixture(async()=>{
  const a=await request();await change('accept',a.bookingId);
  const fields='id,type,booking_id,ride_id,status,created_at,read_at';
  assert.equal((await api('authenticated',t.driver,()=>db.query(`select ${fields} from public.notifications`))).rows.length,2);
  assert.equal((await api('authenticated',t.alice,()=>db.query(`select ${fields} from public.notifications`))).rows.length,1);
  assert.equal((await api('authenticated',t.bob,()=>db.query(`select ${fields} from public.notifications`))).rows.length,0);
  for(const role of ['anon','authenticated','service_role']){
    for(const table of ['public.bookings','sathchalo_private.booking_operations','sathchalo_private.notification_outbox'])
      for(const sql of [`select * from ${table}`,`insert into ${table} default values`,`update ${table} set ${table.endsWith('notification_outbox')?'available_at':'created_at'}=now()`,`delete from ${table}`])
        await assert.rejects(api(role,t.driver,()=>db.exec(sql)),{code:'42501'});
    for(const sql of ['insert into public.notifications default values','update public.notifications set read_at=now()','delete from public.notifications'])await assert.rejects(api(role,t.alice,()=>db.exec(sql)),{code:'42501'});
    await assert.rejects(api(role,t.driver,()=>db.query('select sathchalo_private.change_booking($1,$2,$3)',[id(201),a.bookingId,'accept'])),{code:'42501'});
  }
  for(const role of ['anon','service_role']){
    await assert.rejects(request(t.bob,id(100),t.ride,t.pickup,role),{code:'42501'});
    for(const action of ['accept','reject','cancel'])await assert.rejects(change(action,a.bookingId,t.driver,id(202),role),{code:'42501'});
    await assert.rejects(api(role,t.driver,()=>db.query(`select ${fields} from public.notifications`)),{code:'42501'});
  }
}));

test('reduced reviewed vehicle capacity denies requests and acceptance on an existing larger ride',()=>fixture(async()=>{
  await db.query('update public.rides set seats_total=2,seats_remaining=2 where id=$1',[t.ride]);
  const a=await request();await db.exec('update public.vehicles set passenger_capacity=1');
  await assert.rejects(request(t.bob),{code:'42501'});await assert.rejects(change('accept',a.bookingId),{code:'42501'});
  assert.equal(await remaining(),2);assert.equal(await count('public.bookings',"status='confirmed'"),0);
}));

test('notification-outbox failure rolls back the seat, booking decision, receipt, audit and new notifications together',()=>fixture(async()=>{
  const a=await request();
  await db.exec('alter table sathchalo_private.notification_outbox add constraint synthetic_dispatch_failure check(attempts<0) not valid');
  await assert.rejects(change('accept',a.bookingId),{code:'23514'});
  assert.equal(await remaining(),1);assert.equal(await count('public.bookings',"status='pending'"),1);
  assert.equal(await count('sathchalo_private.booking_operations'),1);assert.equal(await count('public.audit_logs'),1);
  assert.equal(await count('public.notifications'),1);assert.equal(await count('sathchalo_private.notification_outbox'),1);
}));

test('constraints enforce no self-booking, matching ride pickup, one active request and non-negative agreed contribution',()=>fixture(async()=>{
  await assert.rejects(guard(()=>db.query('insert into public.bookings(ride_id,driver_id,passenger_id,pickup_id,agreed_contribution) values($1,$2,$2,$3,0)',[t.ride,t.driver,t.pickup])),{code:'23514'});
  await assert.rejects(guard(()=>db.query('insert into public.bookings(ride_id,driver_id,passenger_id,pickup_id,agreed_contribution) values($1,$2,$3,$4,0)',[t.ride,t.driver,t.alice,t.pickup2])),{code:'23503'});
  await request();await assert.rejects(guard(()=>db.exec('update public.bookings set agreed_contribution=-1')),{code:'23514'});
  assert.equal((await db.query("select bool_and(relrowsecurity) enabled from pg_class where oid in ('public.bookings'::regclass,'public.notifications'::regclass,'sathchalo_private.booking_operations'::regclass,'sathchalo_private.notification_outbox'::regclass)")).rows[0].enabled,true);
}));
