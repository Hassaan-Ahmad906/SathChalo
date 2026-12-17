import assert from 'node:assert/strict';
import {before,after,test} from 'node:test';
import {PGlite} from '@electric-sql/pglite';
import {schemaSQL,fixtureSQL,ids as t,id} from './booking-fixture.mjs';
const db=new PGlite();before(async()=>db.exec(await schemaSQL()));after(()=>db.close());
async function api(user,name,args=[],role='authenticated'){
  await db.exec('savepoint operation');try{
    await db.exec('set local role '+role);await db.query("select set_config('request.jwt.claim.sub',$1,true)",[user??'']);
    const result=(await db.query('select public.'+name+'('+args.map((_,i)=>'$'+(i+1)).join(',')+') result',args)).rows[0]?.result;
    await db.exec('reset role;release savepoint operation');return result;
  }catch(error){await db.exec('rollback to savepoint operation;release savepoint operation');throw error;}
}
async function fixture(run){await db.exec('begin');try{await db.exec(fixtureSQL());
  const b=await api(t.alice,'request_booking',[id(100),t.ride,t.pickup]);await run(b.bookingId);
}finally{await db.exec('rollback');}}
async function completed(b){await api(t.driver,'accept_booking',[id(200),b]);await api(t.driver,'start_ride',[id(300),t.ride]);await api(t.driver,'complete_ride',[id(301),t.ride]);}
const rate=(b,who=t.alice,op=id(500),score=5,comment='A comfortable shared trip.')=>api(who,'submit_rating',[b,op,score,comment]);
const report=(b,who=t.alice,op=id(600),category='unsafe_driving',details='Synthetic unsafe driving concern.')=>api(who,'submit_report',[b,op,category,details]);
test('rating is available only after completion and only once per actual counterpart',()=>fixture(async b=>{
  await assert.rejects(rate(b),{code:'42501'});await completed(b);const result=await rate(b);
  assert.deepEqual(result.rating,{operationId:id(500),score:5,comment:'A comfortable shared trip.'});assert.equal(result.canRate,false);
  await assert.rejects(rate(b,t.alice,id(501)),{code:'23505'});await rate(b,t.driver,id(502),4,null);
  const rows=(await db.query('select reviewer_id,reviewee_id from public.ratings order by reviewer_id')).rows;
  assert.equal(rows.length,2);assert.ok(rows.every(r=>r.reviewer_id!==r.reviewee_id));
}));
test('exact rating retries are safe, changed payloads/targets conflict and invalid scores/comments are rejected',()=>fixture(async b=>{
  await completed(b);const a=await rate(b);assert.deepEqual(await rate(b),a);
  await assert.rejects(rate(b,t.alice,id(500),1),{code:'23505'});
  for(const score of [0,6,null])await assert.rejects(rate(b,t.driver,id(501),score),{code:'22023'});
  await assert.rejects(rate(b,t.driver,id(501),4,'x'.repeat(501)),{code:'22023'});
  assert.equal((await db.query("select count(*) n from public.audit_logs where action='feedback.rating_submitted'")).rows[0].n,1);
}));
test('outsiders, changed campus, expiry and suspension cannot read or submit another trip feedback',()=>fixture(async b=>{
  await completed(b);
  for(const who of [t.bob,t.otherCampus,t.outsider,t.pending,null])await assert.rejects(api(who,'get_trip_feedback',[b]),{code:'42501'});
  await db.query('update public.profiles set campus_id=$1 where id=$2',[t.campus2,t.alice]);await assert.rejects(rate(b),{code:'42501'});
  await db.query('update public.profiles set campus_id=$1,verification_status=\'suspended\' where id=$2',[t.campus,t.alice]);await assert.rejects(report(b),{code:'42501'});
}));
test('blocking prevents new ratings while private misconduct reporting remains available on a closed trip',()=>fixture(async b=>{
  await completed(b);await db.query('insert into public.user_blocks(blocker_id,blocked_id) values($1,$2)',[t.alice,t.driver]);
  await assert.rejects(rate(b),{code:'42501'});const result=await report(b);assert.equal(result.report.status,'open');assert.equal(result.canReport,false);
  assert.deepEqual(await report(b),result);await assert.rejects(report(b,t.alice,id(601)),{code:'23505'});
  const driver=await api(t.driver,'get_trip_feedback',[b]);assert.equal(driver.report,null);
}));
test('reports derive their counterpart/campus and work for pending and cancelled bookings without authorizing communication',()=>fixture(async b=>{
  await api(t.alice,'cancel_booking',[id(200),b]);const result=await report(b);assert.equal(result.canRate,false);
  const row=(await db.query('select reported_user_id,campus_id from public.reports')).rows[0];assert.equal(row.reported_user_id,t.driver);assert.equal(row.campus_id,t.campus);
  await assert.rejects(report(b,t.alice,id(600),'harassment'),{code:'23505'});
  await assert.rejects(report(b,t.driver,id(601),'other','short'),{code:'22023'});
}));
test('API roles cannot directly inspect reports, comments, ratings or private feedback helpers',()=>fixture(async b=>{
  await completed(b);await rate(b);await report(b);
  for(const role of ['anon','authenticated','service_role'])for(const table of ['ratings','reports']){
    await db.exec('savepoint denied');await db.exec('set local role '+role);
    await assert.rejects(db.query('select * from public.'+table),{code:'42501'});await db.exec('rollback to savepoint denied;release savepoint denied');
  }
  for(const role of ['anon','service_role'])await assert.rejects(api(t.alice,'get_trip_feedback',[b],role),{code:'42501'});
}));
test('an audit failure rolls back the rating and its operation, leaving a safe exact retry',()=>fixture(async b=>{
  await completed(b);await db.exec("alter table public.audit_logs add constraint synthetic_failure check(action<>'feedback.rating_submitted') not valid");
  await assert.rejects(rate(b),{code:'23514'});assert.equal((await db.query('select count(*) n from public.ratings')).rows[0].n,0);
  await db.exec('alter table public.audit_logs drop constraint synthetic_failure');await rate(b);
}));
test('eligible completed ratings affect ranking, revoked authors revert to neutral and legacy previews remain compatible',()=>fixture(async b=>{
  const args=[new Date().toISOString(),new Date(Date.now()+3*86400000).toISOString()];
  const before=await api(t.bob,'recommend_rides_with_feedback',args);assert.equal(before[0].match.rating,0.5);
  await completed(b);await rate(b);const result=await api(t.bob,'recommend_rides_with_feedback',args);
  assert.equal(result[0].match.rating,1);assert.equal(result[0].match.ratingBasis,'completed_trips');assert.ok(result[0].match.reasons.includes('trip_ratings'));
  assert.equal((await api(t.bob,'recommend_rides',args))[0].match.rating,0.5);
  assert.equal(JSON.stringify(result).includes('A comfortable shared trip'),false);
  await db.query("update public.profiles set verification_status='suspended' where id=$1",[t.alice]);
  const revoked=await api(t.bob,'recommend_rides_with_feedback',args);assert.equal(revoked[0].match.rating,0.5);assert.equal(revoked[0].match.ratingBasis,'neutral_unavailable');
}));
