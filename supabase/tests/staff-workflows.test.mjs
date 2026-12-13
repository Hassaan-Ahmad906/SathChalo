import assert from 'node:assert/strict';
import {before,after,test} from 'node:test';
import {PGlite} from '@electric-sql/pglite';
import {schemaSQL,fixtureSQL,ids as t,id} from './booking-fixture.mjs';
const db=new PGlite(),system=id(901),coordinator=id(902),newStaff=id(903);
before(async()=>{await db.exec(await schemaSQL());await db.exec("alter table auth.users add column email_confirmed_at timestamptz default '2026-01-01'");});after(()=>db.close());
async function api(name,args=[],user=null,role='service_role'){
  await db.exec('savepoint operation');try{
    await db.exec('set local role '+role);await db.query("select set_config('request.jwt.claim.sub',$1,true)",[user??'']);
    const result=(await db.query('select public.'+name+'('+args.map((_,i)=>'$'+(i+1)).join(',')+') result',args)).rows[0]?.result;
    await db.exec('reset role;release savepoint operation');return result;
  }catch(error){await db.exec('rollback to savepoint operation;release savepoint operation');throw error;}
}
const student=(who,name,args=[])=>api(name,args,who,'authenticated');
async function fixture(run){await db.exec('begin');try{
  await db.exec(fixtureSQL());await db.query('insert into auth.users(id,email) values($1,$2),($3,$4),($5,$6)',[system,'system@example.test',coordinator,'coordinator@example.test',newStaff,'newstaff@example.test']);
  await db.query("insert into public.staff_assignments(user_id,role,university_id,campus_id) values($1,'system_admin',null,null),($2,'coordinator',$3,$4),($5,'university_admin',$3,$4)",[system,coordinator,t.university,t.campus,t.reviewer]);
  const b=await student(t.alice,'request_booking',[id(100),t.ride,t.pickup]);
  const result=await student(t.alice,'submit_report',[b.bookingId,id(600),'unsafe_driving','Synthetic unsafe driving concern.']);
  await run(b.bookingId,result.report.id);
}finally{await db.exec('rollback');}}
const review=(r,action='warn',actor=t.reviewer,op=id(700),mfa=true)=>api('review_report',[actor,mfa,r,op,action,'Synthetic reason for the campus decision.']);
test('all privileged workflows require service transport plus current signed-MFA campus authority',()=>fixture(async(_b,r)=>{
  for(const role of ['anon','authenticated'])await assert.rejects(api('get_report_detail',[t.reviewer,true,r],t.reviewer,role),{code:'42501'});
  for(const actor of [coordinator,system,t.alice,t.otherCampus,null])await assert.rejects(api('get_report_detail',[actor,true,r]),{code:'42501'});
  await assert.rejects(api('get_report_detail',[t.reviewer,false,r]),{code:'42501'});
  assert.equal((await api('get_staff_campuses',[coordinator,true,'coordinator'])).length,1);
  assert.deepEqual(await api('get_staff_campuses',[coordinator,true,'system_admin']),[]);
  await db.query('update public.staff_assignments set is_active=false where user_id=$1',[t.reviewer]);await assert.rejects(review(r),{code:'42501'});
}));
test('report details expose only bounded case context and case messages, never identity evidence',()=>fixture(async(b,r)=>{
  await student(t.alice,'send_chat_message',[b,id(500),'Synthetic booking message.']);
  const result=await api('get_report_detail',[t.reviewer,true,r]);assert.equal(result.details,'Synthetic unsafe driving concern.');assert.equal(result.messages.length,1);
  assert.equal(result.messages[0].role,'Reporter');assert.equal(/cnic|licence|email|phone|address|token|cipher/i.test(JSON.stringify(result)),false);
  assert.equal((await api('get_report_queue',[t.reviewer,true,t.campus])).length,1);
  await assert.rejects(api('get_report_queue',[t.reviewer,true,t.campus2]),{code:'42501'});
}));
test('warnings and dismissals are audited, exact retries are safe and contradictory decisions conflict',()=>fixture(async(_b,r)=>{
  const result=await review(r);assert.equal(result.status,'resolved');assert.deepEqual(await review(r),result);
  await assert.rejects(review(r,'suspend'),{code:'23505'});await assert.rejects(review(r,'dismiss',t.reviewer,id(701)),{code:'55000'});
  assert.equal((await db.query("select verification_status from public.profiles where id=$1",[t.driver])).rows[0].verification_status,'verified');
  const target=await student(t.driver,'get_my_moderation');assert.equal(target[0].action,'warn');assert.equal(target[0].canAppeal,true);
  assert.deepEqual(await student(t.alice,'get_my_moderation'),[]);
}));
test('campus suspension revokes current chat/calls and only the account holder can appeal without student privileges',()=>fixture(async(b,r)=>{
  await db.exec("update sathchalo_private.media_control set enabled=true,scheduler_job_id=1,worker_secret_id=gen_random_uuid(),worker_last_success=clock_timestamp(),scheduler_last_tick=clock_timestamp()");
  await student(t.alice,'request_call',[b,id(501),'voice']);await review(r,'suspend');
  assert.equal((await db.query('select status from public.calls')).rows[0].status,'revoked');
  await assert.rejects(student(t.alice,'send_chat_message',[b,id(502),'Synthetic denied message.']),{code:'42501'});
  const d=(await student(t.driver,'get_my_moderation'))[0];
  await assert.rejects(student(t.alice,'submit_moderation_appeal',[d.id,id(800),'Synthetic private appeal.']),{code:'42501'});
  const a=await student(t.driver,'submit_moderation_appeal',[d.id,id(800),'Synthetic private appeal.']);assert.equal(a.status,'open');
  assert.deepEqual(await student(t.driver,'submit_moderation_appeal',[d.id,id(800),'Synthetic private appeal.']),a);
  assert.equal((await api('get_appeal_queue',[t.reviewer,true,t.campus])).length,1);
  const decision=[t.reviewer,true,a.id,id(801),true,'Synthetic accepted appeal reason.'];
  assert.equal((await api('review_moderation_appeal',decision)).status,'accepted');assert.equal((await api('review_moderation_appeal',decision)).status,'accepted');
  assert.equal((await db.query('select verification_status from public.profiles where id=$1',[t.driver])).rows[0].verification_status,'verified');
  assert.equal((await db.query('select status from public.calls')).rows[0].status,'revoked','Restoring eligibility must not revive media');
}));
test('accepting an appeal never renews an expired approval or affects another campus',()=>fixture(async(_b,r)=>{
  await review(r,'suspend');const d=(await student(t.driver,'get_my_moderation'))[0];const a=await student(t.driver,'submit_moderation_appeal',[d.id,id(800),'Synthetic private appeal.']);
  await db.query("update public.profiles set verification_valid_until=clock_timestamp()-interval '1 hour' where id=$1",[t.driver]);
  await api('review_moderation_appeal',[t.reviewer,true,a.id,id(801),true,'Synthetic accepted appeal reason.']);
  assert.equal((await db.query('select verification_status from public.profiles where id=$1',[t.driver])).rows[0].verification_status,'rejected');
}));
test('coordinator dashboard suppresses groups below five distinct students and contains no identifiers',()=>fixture(async()=>{
  let result=await api('get_campus_dashboard',[coordinator,true,t.campus]);assert.deepEqual(result.demand,[]);assert.equal(result.minimumStudents,5);
  for(let n=1001;n<=1004;n++){
    await db.query('insert into auth.users(id,email) values($1,$2)',[id(n),'synthetic'+n+'@example.test']);
    await db.query("insert into public.profiles(id,university_id,campus_id,full_name,student_no,verification_status,verified_by,verified_at,verification_valid_until) values($1,$2,$3,'Synthetic Student',$4,'verified',$5,clock_timestamp(),'2099-01-01')",[id(n),t.university,t.campus,'synthetic-'+n,t.reviewer]);
    await student(id(n),'request_booking',[id(100),t.ride,t.pickup]);
  }
  result=await api('get_campus_dashboard',[coordinator,true,t.campus]);assert.equal(result.demand[0].requests,5);assert.equal(result.demand[0].area,'Unmapped public stops');
  assert.equal(/passenger|userId|fullName|email|phone|studentNo|bookingId/.test(JSON.stringify(result)),false);
  await assert.rejects(api('get_campus_dashboard',[coordinator,true,t.campus2]),{code:'42501'});
}));
test('only a current system administrator can assign separate confirmed campus staff, with bounded expiry and exact receipts',()=>fixture(async()=>{
  const expiry=new Date(Date.now()+10*86400000).toISOString(),args=[system,true,id(850),newStaff,'coordinator',t.campus,true,expiry,'Synthetic coordinator provisioning reason.'];
  const result=await api('set_campus_staff',args);assert.equal(result.active,true);assert.deepEqual(await api('set_campus_staff',args),result);
  await assert.rejects(api('set_campus_staff',[...args.slice(0,6),false,...args.slice(7)]),{code:'23505'});
  for(const actor of [coordinator,t.reviewer,t.alice])await assert.rejects(api('set_campus_staff',[actor,...args.slice(1)]),{code:'42501'});
  await assert.rejects(api('set_campus_staff',[system,true,id(851),t.alice,...args.slice(4)]),{code:'42501'});
  await assert.rejects(api('set_campus_staff',[system,true,id(851),newStaff,'system_admin',...args.slice(5)]),{code:'22023'});
  const view=await api('get_system_staff',[system,true]);assert.ok(view.assignments.some(a=>a.userId===newStaff));assert.ok(view.audit.some(a=>a.action==='staff.assignment_changed'));
  const revoke=[...args];revoke[2]=id(852);revoke[6]=false;assert.equal((await api('set_campus_staff',revoke)).active,false);
}));
test('reviewers cannot act on their own report/target, and audit failure rolls back all moderation changes',()=>fixture(async(_b,r)=>{
  await db.query("insert into public.staff_assignments(user_id,role,university_id,campus_id) values($1,'university_admin',$2,$3)",[t.alice,t.university,t.campus]);
  await assert.rejects(review(r,'warn',t.alice),{code:'42501'});
  await db.exec("alter table public.audit_logs add constraint synthetic_failure check(action<>'moderation.suspend') not valid");
  await assert.rejects(review(r,'suspend'),{code:'23514'});
  assert.equal((await db.query('select status from public.reports')).rows[0].status,'open');
  assert.equal((await db.query('select verification_status from public.profiles where id=$1',[t.driver])).rows[0].verification_status,'verified');
}));
test('uncertain workspace actions resolve only the signed actor reference under current scope without replay',()=>fixture(async(_b,r)=>{
  assert.deepEqual(await api('resolve_staff_workflow',[t.reviewer,true,id(700),'report']),{found:false});
  await review(r);const result=await api('resolve_staff_workflow',[t.reviewer,true,id(700),'report']);
  assert.equal(result.found,true);assert.equal(result.id,r);assert.equal(result.operationId,id(700));assert.equal(result.status,'resolved');
  await assert.rejects(api('resolve_staff_workflow',[coordinator,true,id(700),'report']),{code:'42501'});
  await db.query('update public.staff_assignments set is_active=false where user_id=$1',[t.reviewer]);
  await assert.rejects(api('resolve_staff_workflow',[t.reviewer,true,id(700),'report']),{code:'42501'});
}));
