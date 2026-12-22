import assert from 'node:assert/strict';
import { before,after,test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';
import { schemaSQL,fixtureSQL,ids as t,id } from './booking-fixture.mjs';
const db=new PGlite();before(async()=>db.exec(await schemaSQL()));after(()=>db.close());
const from='2090-01-02T00:00:00Z',until='2090-01-03T00:00:00Z',preferred='2090-01-02T06:00:00Z';
async function guard(run){await db.exec('savepoint op');try{const result=await run();await db.exec('release savepoint op');return result;}catch(e){await db.exec('rollback to savepoint op;release savepoint op');throw e;}}
async function api(role,user,run){return guard(async()=>{await db.exec(`set local role ${role}`);await db.query("select set_config('request.jwt.claim.sub',$1,true)",[user??'']);try{return await run();}finally{await db.exec('reset role').catch(()=>{});}});}
async function fixture(run){await db.exec('begin');try{await db.exec(fixtureSQL());await db.query('update public.rides set departure_at=$1::timestamptz+case when id=$2 then interval \'0 hour\' else interval \'1 hour\' end',[preferred,t.ride]);await run();}finally{await db.exec('rollback');}}
async function recommend(patch={},user=t.alice,role='authenticated'){
  const p={from,until,destination:'Campus',pickup:'Public library entrance',preferred,budget:150,latitude:null,longitude:null,limit:50,...patch};
  return (await api(role,user,()=>db.query('select public.recommend_rides($1,$2,$3,$4,$5,$6,$7,$8,$9) result',Object.values(p)))).rows[0].result;
}
test('required weighted example and absent-budget redistribution are exact and reject invalid factors',()=>fixture(async()=>{
  assert.equal(Number((await db.query('select sathchalo_private.ride_match_score(.9,.8,1,.8) score')).rows[0].score),87.5);
  assert.ok(Math.abs(Number((await db.query('select sathchalo_private.ride_match_score(1,1,null,.5) score')).rows[0].score)-100*.8/.85)<1e-9);
  for(const value of ['-0.1','1.1','NaN'])await assert.rejects(guard(()=>db.query('select sathchalo_private.ride_match_score($1,1,1,.5)',[value])),{code:'22023'});
}));
test('eligible matches rank deterministically with truthful label/time/budget and neutral-rating explanations',()=>fixture(async()=>{
  const rows=await recommend();assert.deepEqual(rows.map(r=>r.id),[t.ride,t.ride2]);assert.equal(rows[0].match.score,95);
  assert.deepEqual(rows[0].match.reasons,['pickup_words_match','departure_fits','within_budget','neutral_rating']);
  assert.equal(rows[0].match.rating,.5);assert.equal(rows[0].match.ratingBasis,'neutral_unavailable');assert.equal(rows[0].match.routeBasis,'waypoint_words');assert.equal(rows[0].match.waypointDistanceKm,null);
  assert.deepEqual(await recommend(),rows);assert.ok(!/latitude|longitude|email|phone|studentNo|driverId|plate|licence/.test(JSON.stringify(rows)));
}));
test('budget is optional and a preference rather than an invented safety score or hidden hard exclusion',()=>fixture(async()=>{
  const noBudget=await recommend({budget:null});assert.equal(noBudget[0].match.budget,null);assert.equal(noBudget[0].match.score,94.1);assert.ok(!noBudget[0].match.reasons.includes('within_budget'));
  const freePreference=await recommend({budget:0});assert.equal(freePreference.length,2);assert.equal(freePreference[0].match.budget,0);
  await db.query('update public.rides set contribution=0 where id=$1',[t.ride]);assert.equal((await recommend({budget:0}))[0].match.budget,1);
}));
test('manual public-point proximity is straight distance only, with a neutral fallback when coordinates are absent',()=>fixture(async()=>{
  await db.query('update public.pickup_points set latitude=31.5,longitude=74.3 where id=$1',[t.pickup]);
  const rows=await recommend({latitude:31.5,longitude:74.3});assert.equal(rows[0].match.route,1);assert.equal(rows[0].match.waypointDistanceKm,0);assert.equal(rows[0].match.routeBasis,'public_waypoint_distance');assert.ok(rows[0].match.reasons.includes('near_public_pickup'));
  const noData=await recommend({latitude:0,longitude:0,pickup:''});const missing=noData.find(r=>r.id===t.ride2);assert.equal(missing.match.route,.5);assert.equal(missing.match.routeBasis,'coordinates_unavailable');
  assert.ok(Number((await db.query('select sathchalo_private.public_point_distance_km(0,0,0,1) km')).rows[0].km)>111);
}));
test('ineligible/full/self/expired/cross-campus rides never enter ranking, even with perfect matching preferences',()=>fixture(async()=>{
  assert.deepEqual(await recommend({},t.driver),[]);assert.deepEqual(await recommend({},t.otherCampus),[]);assert.deepEqual(await recommend({},t.outsider),[]);
  await assert.rejects(recommend({},t.pending),{code:'42501'});await assert.rejects(recommend({},null),{code:'42501'});
  for(const sql of ["update public.vehicles set status='revoked'","update public.driver_credentials set status='suspended'",'update public.rides set seats_remaining=0',
    "update public.rides set status='cancelled'","update public.rides set departure_at='2000-01-01'","update public.profiles set verification_valid_until=clock_timestamp()+interval '1 hour' where id='"+t.driver+"'",
    "update public.profiles set campus_id='"+t.campus2+"' where id='"+t.driver+"'"]){
    await db.exec('savepoint exclude');await db.exec(sql);assert.deepEqual(await recommend(),[]);await db.exec('rollback to savepoint exclude;release savepoint exclude');
  }
}));
test('ranking occurs before limit, including a best candidate beyond fifty earlier rides',()=>fixture(async()=>{
  await db.query(`insert into public.rides(driver_id,vehicle_id,university_id,campus_id,origin,destination,departure_at,seats_total,seats_remaining,approved_capacity_snapshot,contribution)
    select $1,$2,$3,$4,'Other public area','Campus gate',$5::timestamptz-interval '2 hours'+i*interval '1 minute',1,1,3,125 from generate_series(1,55) i`,[t.driver,t.car,t.university,t.campus,preferred]);
  await db.query(`insert into public.rides(id,driver_id,vehicle_id,university_id,campus_id,origin,destination,departure_at,seats_total,seats_remaining,approved_capacity_snapshot,contribution)
    values($1,$2,$3,$4,$5,'Best public area','Campus gate',$6,1,1,3,1)`,[id(999),t.driver,t.car,t.university,t.campus,preferred]);
  await db.query("insert into public.pickup_points(ride_id,label,sequence) values($1,'Exact special landmark',1)",[id(999)]);
  const rows=await recommend({pickup:'Exact special landmark',limit:1});assert.equal(rows.length,1);assert.equal(rows[0].id,id(999));
}));
test('time windows and literal destination filters remain authoritative and ties use departure then UUID',()=>fixture(async()=>{
  assert.equal((await recommend({until:'2090-01-02T06:30:00Z'})).length,1);assert.deepEqual(await recommend({destination:'%'}),[]);
  await db.exec('update public.rides set contribution=100');const rows=await recommend({pickup:'',preferred:null,budget:null});assert.equal(rows[0].id,t.ride);
  await db.query('update public.rides set departure_at=$1',[preferred]);assert.deepEqual((await recommend({pickup:'',preferred:null,budget:null})).map(r=>r.id),[t.ride,t.ride2]);
}));
test('malformed preference/coordinate pairs fail without extra grants or caller-provided authority',()=>fixture(async()=>{
  for(const patch of [{from:null},{from:'infinity'},{until:from},{pickup:'a'.repeat(121)},{pickup:'Public\naddress'},{preferred:'2089-01-01'},
    {budget:-1},{budget:'NaN'},{budget:'1.001'},{latitude:31},{latitude:91,longitude:74},{latitude:'NaN',longitude:74},{limit:0},{limit:51}])await assert.rejects(recommend(patch),{code:'22023'});
  for(const role of ['anon','service_role'])await assert.rejects(recommend({},t.alice,role),{code:'42501'});
  for(const role of ['anon','authenticated','service_role'])for(const sql of ['select * from sathchalo_private.discoverable_rides(null,now(),now(),\'\')',
    "select sathchalo_private.landmark_similarity('a','a')",'select sathchalo_private.public_point_distance_km(0,0,0,0)',
    'select sathchalo_private.ride_match_score(1,1,1,1)'])await assert.rejects(api(role,t.alice,()=>db.exec(sql)),{code:'42501'});
}));
