import assert from 'node:assert/strict';
import {before,after,test} from 'node:test';
import {PGlite} from '@electric-sql/pglite';
import {schemaSQL,fixtureSQL,ids as t,id} from './booking-fixture.mjs';
const db=new PGlite();before(async()=>db.exec(await schemaSQL()));after(()=>db.close());
async function fixture(run){await db.exec('begin');try{await db.exec(fixtureSQL());await db.query('update public.pickup_points set latitude=31.5,longitude=74.3 where id=$1',[t.pickup]);await run();}finally{await db.exec('rollback');}}
async function api(user,sql,args=[],role='authenticated'){await db.exec('savepoint op');try{assert.ok(['authenticated','anon','service_role'].includes(role));await db.exec(`set local role ${role}`);await db.query("select set_config('request.jwt.claim.sub',$1,true)",[user??'']);const r=(await db.query(sql,args)).rows[0]?.result;await db.exec('reset role;release savepoint op');return r;}catch(e){await db.exec('rollback to savepoint op;release savepoint op');throw e;}}
const map=(user=t.alice,ride=t.ride,role)=>api(user,'select public.get_ride_map($1) result',[ride],role);
const discovery=(user=t.alice,ids=[t.ride,t.ride2],dest='',role)=>api(user,"select public.get_discovery_map(now(),now()+interval '2 days',$1,$2) result",[dest,ids],role);
test('map DTO returns only explicitly published public points with ordered labels and nullable pins',()=>fixture(async()=>{
 const result=await map();assert.equal(result.rideId,t.ride);assert.deepEqual(Object.keys(result).sort(),['points','rideId','routePlan']);assert.equal(result.routePlan,null);assert.deepEqual(Object.keys(result.points[0]).sort(),['id','label','latitude','longitude','sequence']);assert.equal(result.points[0].latitude,31.5);
 const noPin=await map(t.alice,t.ride2);assert.equal(noPin.points[0].latitude,null);assert.equal(noPin.points[0].longitude,null);
 assert.ok(!/driverId|phone|email|address|plate|studentNo|licence/.test(JSON.stringify(result)));
}));
test('discovery map intersects requested ranked IDs with current eligible campus rides and preserves requested order',()=>fixture(async()=>{
 assert.deepEqual((await discovery(t.alice,[t.ride2,t.ride])).map(r=>r.rideId),[t.ride2,t.ride]);assert.deepEqual(await discovery(t.driver),[]);assert.deepEqual(await discovery(t.otherCampus),[]);assert.deepEqual(await discovery(t.outsider),[]);
 assert.deepEqual(await discovery(t.alice,[id(999)]),[]);assert.deepEqual(await discovery(t.alice,[t.ride],'%'),[]);
 await db.exec('update public.rides set seats_remaining=0');assert.deepEqual(await discovery(),[]);
}));
test('revoked/expired/changed-scope viewers and ineligible visitor rides do not disclose maps',()=>fixture(async()=>{
 for(const user of [t.pending,t.otherCampus,t.outsider,null])await assert.rejects(map(user),{code:'42501'});
 for(const sql of ["update public.profiles set verification_status='suspended' where id='"+t.alice+"'","update public.vehicles set status='revoked'","update public.campuses set is_active=false"]){await db.exec('savepoint revoke');await db.exec(sql);await assert.rejects(map(),{code:'42501'});await db.exec('rollback to savepoint revoke;release savepoint revoke');}
}));
test('original participants retain agreed historical public maps only while current and in the original campus',()=>fixture(async()=>{
 const b=await api(t.alice,'select public.request_booking($1,$2,$3) result',[id(100),t.ride,t.pickup]);await api(t.driver,'select public.accept_booking($1,$2) result',[id(101),b.bookingId]);await api(t.driver,'select public.cancel_ride($1,$2) result',[id(102),t.ride]);
 assert.equal((await map(t.alice)).rideId,t.ride);assert.equal((await map(t.driver)).rideId,t.ride);await assert.rejects(map(t.bob),{code:'42501'});
 await db.query('update public.profiles set campus_id=$1 where id=$2',[t.campus2,t.alice]);await assert.rejects(map(),{code:'42501'});
}));
test('map arrays are bounded/unique and anonymous/service/helper execution remains denied',()=>fixture(async()=>{
 for(const ids of [null,[],Array(51).fill(t.ride),[null],[t.ride,t.ride]])await assert.rejects(discovery(t.alice,ids),{code:'22023'});
 for(const role of ['anon','service_role']){await assert.rejects(map(t.alice,t.ride,role),{code:'42501'});await assert.rejects(discovery(t.alice,[t.ride],'',role),{code:'42501'});}
 await assert.rejects(api(t.alice,'select sathchalo_private.public_ride_map($1) result',[t.ride]),{code:'42501'});
}));
