import assert from 'node:assert/strict';
import {before,after,test} from 'node:test';
import {PGlite} from '@electric-sql/pglite';
import {schemaSQL,fixtureSQL,ids as t,id} from './booking-fixture.mjs';
const db=new PGlite(),coord=id(901),admin=id(902),foreign=id(903),request=id(904);
before(async()=>db.exec(await schemaSQL()));after(()=>db.close());
async function fixture(run){await db.exec('begin');try{
 await db.exec(fixtureSQL());
 await db.query('insert into auth.users(id,email) values($1,$2),($3,$4),($5,$6)',[coord,'coord@example.test',admin,'admin@example.test',foreign,'foreign@example.test']);
 await db.query("insert into public.staff_assignments(user_id,role,university_id,campus_id) values($1,'coordinator',$4,$5),($2,'system_admin',null,null),($3,'coordinator',$4,$6),($7,'university_admin',$4,$5)",[coord,admin,foreign,t.university,t.campus,t.campus2,t.reviewer]);
 await db.query('insert into public.verification_requests(id,user_id,university_id,campus_id) values($1,$2,$3,$4)',[request,t.pending,t.university,t.campus]);
 await run();
}finally{await db.exec('rollback');}}
async function api(name,args,role='service_role'){
 await db.exec('savepoint operation');try{await db.exec('set local role '+role);const r=(await db.query('select public.'+name+'('+args.map((_,i)=>'$'+(i+1)).join(',')+') result',args)).rows[0].result;await db.exec('reset role;release savepoint operation');return r;
 }catch(e){await db.exec('rollback to savepoint operation;release savepoint operation');throw e;}
}
const queue=who=>api('get_student_review_queue',[who,true]);
const reject=who=>api('review_student_verification',[id(910),request,who,true,'rejected','contact_reviewer',{},null,null]);
test('reviewer gets its campus queue while coordinator and administrator cannot bypass existing coverage',()=>fixture(async()=>{
 assert.equal((await queue(t.reviewer)).items.length,1);assert.equal((await queue(coord)).items.length,0);assert.equal((await queue(admin)).items.length,0);
 await assert.rejects(reject(coord),{code:'42501'});await assert.rejects(reject(admin),{code:'42501'});
}));
test('absence of active reviewers routes an unchanged application to only its campus coordinator',()=>fixture(async()=>{
 await db.query('update public.staff_assignments set is_active=false where user_id=$1',[t.reviewer]);
 assert.equal((await queue(coord)).items[0].requestId,request);assert.equal((await queue(foreign)).items.length,0);assert.equal((await queue(admin)).items.length,0);
 assert.equal((await api('get_staff_coverage',[coord,true]))[0].coordinatorQueue,1);
 await reject(coord);assert.equal((await db.query('select status from public.verification_requests where id=$1',[request])).rows[0].status,'rejected');
 assert.equal((await db.query('select reviewer_id from sathchalo_private.student_review_decisions')).rows[0].reviewer_id,coord);
}));
test('missing reviewer and coordinator route to the active global administrator, not a foreign coordinator',()=>fixture(async()=>{
 await db.query('update public.staff_assignments set is_active=false where user_id=any($1::uuid[])',[[t.reviewer,coord]]);
 assert.equal((await queue(admin)).items[0].requestId,request);await assert.rejects(reject(foreign),{code:'42501'});
 const coverage=await api('get_staff_coverage',[admin,true]);assert.equal(coverage.find(c=>c.id===t.campus).adminQueue,1);assert.ok(coverage.length>=3);
 await reject(admin);
}));
test('expired reviewer is unavailable and newly assigned reviewer immediately removes fallback authority',()=>fixture(async()=>{
 await db.query("update public.staff_assignments set expires_at=clock_timestamp()-interval '1 minute' where user_id=$1",[t.reviewer]);
 assert.equal((await queue(coord)).items.length,1);
 await db.query('update public.staff_assignments set expires_at=null where user_id=$1',[t.reviewer]);
 assert.equal((await queue(coord)).items.length,0);await assert.rejects(reject(coord),{code:'42501'});
}));
test('all new access requires trusted transport and MFA; coverage is scoped and contains no private applicant data',()=>fixture(async()=>{
 for(const role of ['anon','authenticated'])await assert.rejects(api('get_staff_coverage',[admin,true],role),{code:'42501'});
 for(const who of [null,t.alice])await assert.rejects(api('get_staff_coverage',[who,true]),{code:'42501'});
 await assert.rejects(api('get_staff_coverage',[coord,false]),{code:'42501'});
 const rows=await api('get_staff_coverage',[coord,true]);assert.equal(rows.length,1);assert.equal(rows[0].id,t.campus);assert.equal(/email|cnic|phone|studentNo|fullName|cipher|requestId/.test(JSON.stringify(rows)),false);
 assert.equal((await api('get_student_review_queue',[coord,false])).allowed,false);
}));
test('an applicant holding the sole reviewer role cannot block escalation or approve themselves',()=>fixture(async()=>{
 await db.query('update public.staff_assignments set user_id=$1 where user_id=$2',[t.pending,t.reviewer]);
 assert.equal((await queue(t.pending)).items.length,0);assert.equal((await queue(coord)).items.length,1);await assert.rejects(reject(t.pending),{code:'42501'});
}));
test('fallback approval retains mandatory evidence and manual confirmations',()=>fixture(async()=>{
 await db.query('update public.staff_assignments set is_active=false where user_id=$1',[t.reviewer]);
 await assert.rejects(api('review_student_verification',[id(910),request,coord,true,'verified',null,{},false,new Date(Date.now()+86400000).toISOString()]),{code:'22023'});
 assert.equal((await db.query('select verification_status from public.profiles where id=$1',[t.pending])).rows[0].verification_status,'pending');
}));

test('driver queue and decision use the same fallback without combining student and driver approval',()=>fixture(async()=>{
 await db.query("update public.driver_credentials set status='pending' where user_id=$1",[t.driver]);await db.query("update public.vehicles set status='pending' where id=$1",[t.car]);
 await db.query("insert into public.driver_verification_requests(id,user_id,vehicle_id,university_id,campus_id,licence_class,expires_on,vehicle_type,model,color,passenger_capacity) values($1,$2,$3,$4,$5,'Motorcar','2099-01-01','car','Synthetic Car','White',3)",[id(920),t.driver,t.car,t.university,t.campus]);
 assert.equal((await api('get_driver_review_queue',[coord,true])).items.length,0);
 await db.query('update public.staff_assignments set is_active=false where user_id=$1',[t.reviewer]);assert.equal((await api('get_driver_review_queue',[coord,true])).items[0].requestId,id(920));
 await api('review_driver_verification',[id(921),id(920),coord,true,'rejected','contact_reviewer',{},null,null]);
 assert.equal((await db.query('select verification_status from public.profiles where id=$1',[t.driver])).rows[0].verification_status,'verified');
 assert.equal((await db.query('select status from public.driver_credentials where user_id=$1',[t.driver])).rows[0].status,'rejected');
}));
test('banned staff do not count as available review coverage',()=>fixture(async()=>{
 await db.exec('alter table auth.users add column banned_until timestamptz');await db.query("update auth.users set banned_until=clock_timestamp()+interval '1 day' where id=$1",[t.reviewer]);
 assert.equal((await queue(coord)).items.length,1);assert.equal((await queue(t.reviewer)).allowed,false);
}));

test('coverage counts exclude currently restricted applications and resume with pending state',()=>fixture(async()=>{
 await db.query('update public.staff_assignments set is_active=false where user_id=$1',[t.reviewer]);
 assert.equal((await api('get_staff_coverage',[coord,true]))[0].coordinatorQueue,1);
 await api('control_campus_member',[coord,true,id(980),t.pending,'suspend','Synthetic account restriction reason.']);assert.equal((await api('get_staff_coverage',[coord,true]))[0].coordinatorQueue,0);assert.equal((await queue(coord)).items.length,0);
 await api('control_campus_member',[coord,true,id(981),t.pending,'restore','Synthetic restriction lifted reason.']);assert.equal((await api('get_staff_coverage',[coord,true]))[0].coordinatorQueue,1);
}));
