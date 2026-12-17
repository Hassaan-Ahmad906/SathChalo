import assert from 'node:assert/strict';
import {before,after,test} from 'node:test';
import {PGlite} from '@electric-sql/pglite';
import {schemaSQL,fixtureSQL,ids as t,id} from './booking-fixture.mjs';
const db=new PGlite();before(async()=>db.exec(await schemaSQL()));after(()=>db.close());
async function fixture(run){await db.exec('begin');try{await db.exec(fixtureSQL());await db.exec("update public.rides set departure_at='2090-01-02T06:00:00Z'");await run();}finally{await db.exec('rollback');}}
async function search(patch={},user=t.alice,role='authenticated'){
  const p={p_from:'2090-01-02T00:00:00Z',p_until:'2090-01-03T00:00:00Z',p_destination:'Campus',p_limit:50,...patch};
  await db.exec('savepoint op');try{await db.exec('set local role '+role);await db.query("select set_config('request.jwt.claim.sub',$1,true)",[user??'']);
    const keys=Object.keys(p),r=await db.query('select public.search_filtered_rides('+keys.map((k,i)=>k+' => $'+(i+1)).join(',')+') result',Object.values(p));
    await db.exec('reset role;release savepoint op');return r.rows[0].result;
  }catch(e){await db.exec('rollback to savepoint op;release savepoint op');throw e;}
}
test('hard price, literal origin, time and available-seat filters exclude candidates before ranking',()=>fixture(async()=>{
  assert.deepEqual((await search({p_max_price:125.5})).map(r=>r.id),[t.ride]);
  assert.deepEqual(await search({p_max_price:125.49}),[]);
  assert.deepEqual((await search({p_origin:'PARK'})).map(r=>r.id),[t.ride2]);
  assert.deepEqual(await search({p_origin:'%'}),[]);
  assert.deepEqual(await search({p_from:'2090-01-02T06:01:00Z'}),[]);
  assert.deepEqual(await search({p_min_seats:2}),[]);
  await db.query('update public.rides set seats_total=2,seats_remaining=2 where id=$1',[t.ride]);
  assert.deepEqual((await search({p_min_seats:2})).map(r=>r.id),[t.ride]);
  await db.query('update public.rides set contribution=0 where id=$1',[t.ride]);assert.equal((await search({p_max_price:0}))[0].id,t.ride);
}));
test('distance filters require a public pin and exclude missing coordinates, using unrounded distance',()=>fixture(async()=>{
  await db.query('update public.pickup_points set latitude=31.5,longitude=74.3 where id=$1',[t.pickup]);
  assert.deepEqual((await search({p_latitude:31.5,p_longitude:74.3,p_max_distance:0.1})).map(r=>r.id),[t.ride]);
  assert.deepEqual(await search({p_latitude:31.6,p_longitude:74.3,p_max_distance:1}),[]);
  await assert.rejects(search({p_max_distance:1}),{code:'22023'});
}));
test('rating filter uses eligible actual completed ratings rather than a neutral new-driver value',()=>fixture(async()=>{
  assert.deepEqual(await search({p_min_rating:3}),[]);
  // Complete and rate one actual shared booking, leaving the second ride discoverable.
  await db.query("select set_config('request.jwt.claim.sub',$1,true)",[t.alice]);
  const b=(await db.query('select public.request_booking($1,$2,$3) r',[id(100),t.ride,t.pickup])).rows[0].r.bookingId;
  await db.query("select set_config('request.jwt.claim.sub',$1,true)",[t.driver]);
  await db.query('select public.accept_booking($1,$2)',[id(101),b]);await db.query('select public.start_ride($1,$2)',[id(102),t.ride]);await db.query('select public.complete_ride($1,$2)',[id(103),t.ride]);
  await db.query("select set_config('request.jwt.claim.sub',$1,true)",[t.alice]);await db.query('select public.submit_rating($1,$2,4,null)',[b,id(104)]);
  assert.equal((await search({p_min_rating:4}))[0].id,t.ride2);assert.deepEqual(await search({p_min_rating:4.1}),[]);
  await db.query("update public.profiles set verification_status='suspended' where id=$1",[t.alice]);
  assert.deepEqual(await search({p_min_rating:3},t.bob),[]);
}));
test('filtering runs over the entire eligible set before limit, including beyond fifty rejected rides',()=>fixture(async()=>{
  await db.query(`insert into public.rides(driver_id,vehicle_id,university_id,campus_id,origin,destination,departure_at,seats_total,seats_remaining,approved_capacity_snapshot,contribution)
    select $1,$2,$3,$4,'Other public area','Campus gate','2090-01-02T04:00Z'::timestamptz+i*interval '1 minute',1,1,3,100 from generate_series(1,55) i`,[t.driver,t.car,t.university,t.campus]);
  assert.equal((await search({p_origin:'library',p_limit:1}))[0].id,t.ride);
}));
test('malformed filters and API roles fail closed without authority or private metadata leakage',()=>fixture(async()=>{
  for(const patch of [{p_origin:null},{p_origin:'x\n'},{p_min_seats:0},{p_min_seats:9},{p_max_price:-1},{p_max_price:'NaN'},{p_max_price:1.001},
    {p_min_rating:0},{p_min_rating:5.1},{p_min_rating:'NaN'},{p_latitude:31,p_longitude:74,p_max_distance:0},{p_latitude:31,p_longitude:74,p_max_distance:101}])await assert.rejects(search(patch),{code:'22023'});
  for(const role of ['anon','service_role'])await assert.rejects(search({},t.alice,role),{code:'42501'});
  await assert.rejects(search({},t.pending),{code:'42501'});assert.deepEqual(await search({},t.otherCampus),[]);
  assert.ok(!/email|phone|studentNo|driverId|licence|comment|reviewerId/.test(JSON.stringify(await search())));
  await db.exec("update public.vehicles set status='revoked'");assert.deepEqual(await search(),[]);
}));
