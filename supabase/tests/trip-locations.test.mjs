import assert from 'node:assert/strict';
import { before,after,test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';
import { schemaSQL,fixtureSQL,ids as t,id } from './booking-fixture.mjs';
const db=new PGlite();before(async()=>db.exec(await schemaSQL()));after(()=>db.close());
async function api(user,sql,args=[],role='authenticated'){await db.exec('savepoint op');try{await db.exec(`set local role ${role}`);await db.query("select set_config('request.jwt.claim.sub',$1,true)",[user??'']);const r=(await db.query(sql,args)).rows[0]?.result;await db.exec('reset role;release savepoint op');return r;}catch(e){await db.exec('rollback to savepoint op;release savepoint op');throw e;}}
async function fixture(run){await db.exec('begin');try{await db.exec(fixtureSQL());await db.query("update public.rides set departure_at=now()+interval '30 minutes',seats_total=2,seats_remaining=2 where id=$1",[t.ride]);
 for(const [n,user] of [[1,t.alice],[2,t.bob]]){const b=await api(user,'select public.request_booking($1,$2,$3) result',[id(600+n),t.ride,t.pickup]);await api(t.driver,'select public.accept_booking($1,$2) result',[id(610+n),b.bookingId]);}
 await run();}finally{await db.exec('rollback');}}
const begin=(user=t.driver,session=id(700),ride=t.ride)=>api(user,'select public.begin_trip_location($1,$2) result',[ride,session]);
const update=(user=t.driver,session=id(700),lat=31.5)=>api(user,'select public.update_trip_location($1,$2,$3,74.3,10,clock_timestamp()) result',[t.ride,session,lat]);
const read=(user=t.alice)=>api(user,'select public.get_trip_locations($1) result',[t.ride]);
test('locations require explicit lease and confirmed near-departure eligibility',()=>fixture(async()=>{
 await assert.rejects(update(),{code:'42501'});await begin();await update();assert.equal((await read()).participants.find(p=>p.role==='driver').point.latitude,31.5);
 for(const user of [t.pending,t.otherCampus,t.outsider,null]){await assert.rejects(begin(user),{code:'42501'});await assert.rejects(read(user),{code:'42501'});}
 await db.query("update public.rides set departure_at=now()+interval '2 hours' where id=$1",[t.ride]);await assert.rejects(read(),{code:'42501'});
}));
test('driver sees accepted passengers; a passenger sees only driver and themselves',()=>fixture(async()=>{
 for(const [n,user] of [[0,t.driver],[1,t.alice],[2,t.bob]]){await begin(user,id(700+n));await update(user,id(700+n),31.5+n/100);}
 const driver=await read(t.driver),alice=await read(t.alice),bob=await read(t.bob);
 assert.equal(driver.participants.length,3);assert.equal(alice.participants.length,2);assert.equal(bob.participants.length,2);
 assert.equal(alice.participants.some(p=>p.name==='Synthetic bob'),false);assert.equal(bob.participants.some(p=>p.name==='Synthetic alice'),false);
 assert.equal(alice.participants.filter(p=>p.mine).length,1);assert.ok(!/sessionId|userId|phone|email|accuracy|address/.test(JSON.stringify(driver)));
}));
test('stopping prevents late updates and an old device cannot stop the newer lease',()=>fixture(async()=>{
 await begin();await update();await begin(t.driver,id(701));
 await api(t.driver,'select public.stop_trip_location($1,$2) result',[t.ride,id(700)]);await update(t.driver,id(701));
 await api(t.driver,'select public.stop_trip_location($1,$2) result',[t.ride,id(701)]);await assert.rejects(update(t.driver,id(701)),{code:'42501'});
 assert.equal((await read()).participants.find(p=>p.role==='driver').point,null);
}));
test('freshness, coordinate accuracy, replay and frequency bounds are enforced server-side',()=>fixture(async()=>{
 await begin();for(const lat of [NaN,Infinity,91,-91])await assert.rejects(update(t.driver,id(700),lat),{code:'22023'});
 for(const sql of ["select public.update_trip_location($1,$2,31,74,201,clock_timestamp()) result","select public.update_trip_location($1,$2,31,74,10,clock_timestamp()-interval '2 minutes') result","select public.update_trip_location($1,$2,31,74,10,clock_timestamp()+interval '1 hour') result"])await assert.rejects(api(t.driver,sql,[t.ride,id(700)]),{code:'22023'});
 assert.equal(await update(),true);assert.equal(await update(),false);
}));
test('expired samples are unreadable and removed, without movement history',()=>fixture(async()=>{
 await begin();await update();await db.exec("update sathchalo_private.trip_locations set expires_at=clock_timestamp()-interval '1 second'");
 assert.equal((await read()).participants.find(p=>p.role==='driver').point,null);assert.equal((await db.query('select count(*) n from sathchalo_private.trip_locations')).rows[0].n,0);
 await assert.rejects(update(),{code:'42501'});
}));
test('suspension, scope changes, expired licence and vehicle revocation deny existing access',()=>fixture(async()=>{
 for(const sql of ["update public.profiles set verification_status='suspended' where id='"+t.alice+"'","update public.profiles set campus_id='"+t.campus2+"' where id='"+t.alice+"'","update public.driver_credentials set expires_on=current_date-1","update public.vehicles set status='revoked'","update public.campuses set is_active=false"]){
  await db.exec('savepoint revoke');await begin(t.alice,id(701));await update(t.alice,id(701));await db.exec(sql);await assert.rejects(read(),{code:'42501'});await assert.rejects(update(t.alice,id(701)),{code:'42501'});await db.exec('rollback to savepoint revoke;release savepoint revoke');
 }
}));
test('block denies the affected pair without revealing another passenger',()=>fixture(async()=>{
 await begin();await update();await db.query('insert into public.user_blocks(blocker_id,blocked_id) values($1,$2)',[t.alice,t.driver]);
 await assert.rejects(read(),{code:'42501'});assert.equal((await read(t.bob)).participants.find(p=>p.role==='driver').point.latitude,31.5);
 const driver=await read(t.driver);assert.equal(driver.participants.some(p=>p.name==='Synthetic alice'),false);
}));
test('completion removes all positions and prevents further reads or writes',()=>fixture(async()=>{
 await begin();await update();await api(t.driver,'select public.start_ride($1,$2) result',[id(720),t.ride]);assert.equal((await read()).participants.length,2);
 await api(t.driver,'select public.complete_ride($1,$2) result',[id(721),t.ride]);await assert.rejects(read(),{code:'42501'});await assert.rejects(update(),{code:'42501'});
 assert.equal((await db.query('select count(*) n from sathchalo_private.trip_locations')).rows[0].n,0);
}));
test('private broadcasts contain only empty refresh hints, never coordinates',()=>fixture(async()=>{
 await begin();await update();const rows=(await db.query("select * from realtime.messages where event='location'")).rows;assert.equal(rows.length,3);
 for(const row of rows){assert.equal(row.private,true);assert.deepEqual(row.payload,{});assert.match(row.topic,/^sathchalo:user:/);}
}));
test('sharing never enters the public ride-map DTO',()=>fixture(async()=>{
 await begin();await update(t.driver,id(700),32.56789);const publicMap=await api(t.alice,'select public.get_ride_map($1) result',[t.ride]);
 assert.equal(publicMap.points[0].latitude,null);assert.equal(publicMap.routePlan,null);assert.ok(!JSON.stringify(publicMap).includes('32.56789'));
}));
test('quota limits new position writes but never prevent stopping',()=>fixture(async()=>{
 await begin();await db.exec("insert into sathchalo_private.trip_location_budget values(date_trunc('month',clock_timestamp() at time zone 'UTC')::date,40000)");
 await assert.rejects(update(),{code:'54000'});assert.equal(await api(t.driver,'select public.stop_trip_location($1,$2) result',[t.ride,id(700)]),true);
}));
test('anonymous, service and direct private-table/helper reads cannot disclose locations',()=>fixture(async()=>{
 await begin();await update();for(const role of ['anon','service_role'])await assert.rejects(api(t.driver,'select public.get_trip_locations($1) result',[t.ride],role),{code:'42501'});
 await assert.rejects(api(t.driver,'select * from sathchalo_private.trip_locations'),{code:'42501'});
 await assert.rejects(api(t.driver,'select sathchalo_private.location_actor_allowed($1,$2) result',[t.ride,t.driver]),{code:'42501'});
}));
