import assert from 'node:assert/strict';import {before,after,test} from 'node:test';import {PGlite} from '@electric-sql/pglite';
import {schemaSQL,fixtureSQL,ids as t,id} from './booking-fixture.mjs';
const db=new PGlite();before(async()=>db.exec(await schemaSQL()));after(()=>db.close());
const points=[{latitude:31.5,longitude:74.3},{latitude:31.6,longitude:74.4}],road=mode=>({points,distanceKm:mode==='fastest'?12:10,durationSeconds:mode==='fastest'?600:700,mode,provider:'openrouteservice'});
async function fixture(run){await db.exec('begin');try{await db.exec(fixtureSQL());await db.query("insert into sathchalo_private.ride_route_plans values($1,$2)",[t.ride,JSON.stringify({origin:points[0],destination:points[1],mode:'fastest'})]);await run();}finally{await db.exec('rollback');}}
async function api(user,sql,args=[],role='authenticated'){await db.exec('savepoint op');try{await db.exec('set local role '+role);await db.query("select set_config('request.jwt.claim.sub',$1,true)",[user??'']);const out=(await db.query(sql,args)).rows[0]?.result;await db.exec('reset role;release savepoint op');return out;}catch(e){await db.exec('rollback to savepoint op;release savepoint op');throw e;}}
const reserve=(who=t.driver,request=id(910))=>api(null,'select public.reserve_trip_route($1,$2,$3) result',[who,t.ride,request],'service_role');
const commit=(who=t.driver,request=id(910),fast=road('fastest'),short=road('shortest'))=>api(null,'select public.commit_trip_route($1,$2,$3,$4,$5) result',[who,t.ride,request,JSON.stringify(fast),short===null?null:JSON.stringify(short)],'service_role');
const read=who=>api(who,'select public.get_trip_route($1) result',[t.ride]);
const select=(who,version=1,mode='shortest')=>api(who,'select public.select_trip_route($1,$2,$3) result',[t.ride,version,mode]);
async function started(){const r=await api(t.alice,'select public.request_booking($1,$2,$3) result',[id(911),t.ride,t.pickup]);await api(t.driver,'select public.accept_booking($1,$2) result',[id(912),r.bookingId]);await api(t.driver,'select public.start_ride($1,$2) result',[id(913),t.ride]);return r.bookingId;}
test('active driver and passenger share exactly one default geometry and revision',()=>fixture(async()=>{
 await started();assert.equal(await read(t.alice),null);const context=await reserve();assert.deepEqual(context.points,points);await commit();const a=await read(t.driver),b=await read(t.alice);assert.equal(a.role,'driver');assert.equal(b.role,'passenger');assert.equal(a.mode,'fastest');assert.equal(a.revision,1);for(const key of ['fastest','shortest','waypoints','mode','revision'])assert.deepEqual(a[key],b[key]);assert.equal((await reserve(t.alice)).snapshot.revision,1);
}));
test('only the current driver can change the common route; stale revisions fail closed',()=>fixture(async()=>{
 await started();await reserve();await commit();await assert.rejects(select(t.alice),{code:'42501'});const next=await select(t.driver);assert.equal(next.mode,'shortest');assert.equal(next.revision,2);assert.equal((await read(t.alice)).revision,2);assert.equal((await read(t.alice)).mode,'shortest');await assert.rejects(select(t.driver,1,'fastest'),{code:'40001'});assert.equal((await select(t.driver,2,'shortest')).revision,2);
}));
test('simultaneous initialization uses a token-bound lease and retry reuses the snapshot',()=>fixture(async()=>{
 await started();await reserve();assert.deepEqual(await reserve(t.alice,id(914)),{pending:true});await assert.rejects(commit(t.alice,id(914)),{code:'40001'});await api(null,'select public.abort_trip_route($1,$2) result',[t.ride,id(914)],'service_role');assert.deepEqual(await reserve(t.alice,id(915)),{pending:true});await commit();assert.equal((await reserve(t.alice,id(916))).snapshot.revision,1);
}));
test('foreign campus, unapproved, unconfirmed and anonymous viewers cannot read/init/change routes',()=>fixture(async()=>{
 await assert.rejects(reserve(),{code:'42501'});await started();await reserve();await commit();for(const who of [t.bob,t.otherCampus,t.outsider,t.pending,null]){await assert.rejects(read(who),{code:'42501'});await assert.rejects(reserve(who,id(917)),{code:'42501'});await assert.rejects(select(who),{code:'42501'});}
}));
test('completion and approval revocation erase shared geometry and invalidate in-flight jobs',()=>fixture(async()=>{
 await started();await reserve();await commit();await api(t.driver,'select public.complete_ride($1,$2) result',[id(918),t.ride]);await assert.rejects(read(t.alice),{code:'42501'});await assert.rejects(commit(),{code:'42501'});assert.equal((await db.query('select count(*) n from sathchalo_private.trip_routes')).rows[0].n,0);
}));
test('student suspension, vehicle revocation and blocking deny current read even with old channel permission',()=>fixture(async()=>{
 await started();await reserve();await commit();await db.query("update public.profiles set verification_status='suspended' where id=$1",[t.driver]);await assert.rejects(read(t.alice),{code:'42501'});assert.equal((await db.query('select count(*) n from sathchalo_private.trip_routes')).rows[0].n,0);
}));
test('malformed provider data cannot be committed; absent alternative cannot be selected',()=>fixture(async()=>{
 await started();await reserve();for(const bad of [{...road('fastest'),provider:'maptiler'},{...road('fastest'),points:[{latitude:91,longitude:0},points[1]]},{...road('fastest'),secret:'no'},{...road('fastest'),distanceKm:0}])await assert.rejects(commit(t.driver,id(910),bad),{code:'22023'});await commit(t.driver,id(910),road('fastest'),null);await assert.rejects(select(t.driver),{code:'22023'});
}));
test('legacy rides without route pins remain readable as locations without invented routing',()=>fixture(async()=>{
 await started();await db.query('delete from sathchalo_private.ride_route_plans where ride_id=$1',[t.ride]);assert.deepEqual(await reserve(),{unmapped:true});const data=await api(t.alice,'select public.get_trip_locations($1) result',[t.ride]);assert.equal(data.status,'in_progress');assert.equal(data.participants.length,2);
}));
test('direct table/helper/provider-commit access is denied outside the exact service interface',()=>fixture(async()=>{
 for(const role of ['anon','authenticated','service_role'])for(const table of ['trip_routes','trip_route_jobs'])await assert.rejects(api(t.driver,'select * from sathchalo_private.'+table,[],role),{code:'42501'});
 for(const role of ['anon','authenticated'])await assert.rejects(api(t.driver,'select public.reserve_trip_route($1,$2,$3)',[t.driver,t.ride,id(910)],role),{code:'42501'});
 await assert.rejects(api(t.driver,'select sathchalo_private.trip_route_points($1)',[t.ride]),{code:'42501'});
}));
test('initialization honors the published driver choice while default rides remain recommended',()=>fixture(async()=>{
 await started();await db.query("update sathchalo_private.ride_route_plans set plan=jsonb_set(plan,'{mode}','\"shortest\"') where ride_id=$1",[t.ride]);await reserve();assert.equal((await commit()).mode,'shortest');assert.equal((await read(t.alice)).mode,'shortest');
}));
test('expired initialization lease can be replaced; the old worker cannot commit or cancel it',()=>fixture(async()=>{
 await started();await reserve();await db.exec("update sathchalo_private.trip_route_jobs set expires_at=clock_timestamp()-interval '1 second'");await reserve(t.alice,id(920));await assert.rejects(commit(),{code:'40001'});await api(null,'select public.abort_trip_route($1,$2) result',[t.ride,id(910)],'service_role');assert.equal((await commit(t.alice,id(920))).revision,1);
}));
test('completion between reservation and provider response cannot recreate a route',()=>fixture(async()=>{
 await started();await reserve();await api(t.driver,'select public.complete_ride($1,$2) result',[id(921),t.ride]);await assert.rejects(commit(),{code:'42501'});assert.equal((await db.query('select count(*) n from sathchalo_private.trip_route_jobs')).rows[0].n,0);
}));
test('vehicle revocation and blocking purge canonical data and deny subsequent access',()=>fixture(async()=>{
 await started();await reserve();await commit();await db.query("update public.vehicles set status='rejected' where id=$1",[t.car]);await assert.rejects(read(t.alice),{code:'42501'});assert.equal((await db.query('select count(*) n from sathchalo_private.trip_routes')).rows[0].n,0);
}));
test('cancelled passenger loses access while current driver authorization is rechecked',()=>fixture(async()=>{
 const booking=await started();await reserve();await commit();await db.query("update public.bookings set status='cancelled' where id=$1",[booking]);await assert.rejects(read(t.alice),{code:'42501'});await assert.rejects(select(t.driver),{code:'42501'});
}));
test('rapid route changes are bounded without rejecting an idempotent selection',()=>fixture(async()=>{
 await started();await reserve();await commit();await select(t.driver);await assert.rejects(select(t.driver,2,'fastest'),{code:'54000'});assert.equal((await select(t.driver,2,'shortest')).revision,2);await db.exec("update sathchalo_private.trip_routes set updated_at=clock_timestamp()-interval '4 seconds'");assert.equal((await select(t.driver,2,'fastest')).revision,3);
}));
test('a block immediately removes the affected pair shared-route access',()=>fixture(async()=>{
 await started();await reserve();await commit();await db.query('insert into public.user_blocks(blocker_id,blocked_id) values($1,$2)',[t.alice,t.driver]);await assert.rejects(read(t.alice),{code:'42501'});await assert.rejects(select(t.driver),{code:'42501'});assert.equal((await db.query('select count(*) n from sathchalo_private.trip_routes')).rows[0].n,0);
}));
