import assert from 'node:assert/strict';
import {before,after,test} from 'node:test';
import {PGlite} from '@electric-sql/pglite';
import {schemaSQL,fixtureSQL,ids as t,id} from './booking-fixture.mjs';
const db=new PGlite(),coord=id(931),admin=id(932),candidate=id(933),foreign=id(934);
before(async()=>{await db.exec(await schemaSQL());await db.exec("alter table auth.users add column email_confirmed_at timestamptz default '2026-01-01'");});after(()=>db.close());
async function api(name,args=[],who=null,role='service_role'){
 await db.exec('savepoint operation');try{await db.exec('set local role '+role);await db.query("select set_config('request.jwt.claim.sub',$1,true)",[who??'']);
 const r=(await db.query('select public.'+name+'('+args.map((_,i)=>'$'+(i+1)).join(',')+')result',args)).rows[0].result;await db.exec('reset role;release savepoint operation');return r;
 }catch(e){await db.exec('rollback to savepoint operation;release savepoint operation');throw e;}
}
async function fixture(run){await db.exec('begin');try{await db.exec(fixtureSQL());for(const u of [coord,admin,candidate,foreign])await db.query('insert into auth.users(id,email)values($1,$2)',[u,u+'@example.test']);
 await db.query("insert into public.staff_assignments(user_id,role,university_id,campus_id) values($1,'coordinator',$4,$5),($2,'system_admin',null,null),($3,'coordinator',$4,$6),($7,'university_admin',$4,$5)",[coord,admin,foreign,t.university,t.campus,t.campus2,t.reviewer]);await run();}finally{await db.exec('rollback');}}
const control=(action='suspend',who=coord,user=t.alice,op=id(950))=>api('control_campus_member',[who,true,op,user,action,'Synthetic campus operational decision.']);
const assign=(who,role='university_admin',campus=t.campus,user=candidate,op=id(960),active=true)=>api('set_campus_staff',[who,true,op,user,role,campus,active,new Date(Date.now()+10*86400000).toISOString(),'Synthetic staff assignment decision.']);
test('member roster and profile enforce campus authority and hide identity evidence and rater identities',()=>fixture(async()=>{
 const rows=await api('get_campus_members',[coord,true,t.campus,'',null]);assert.ok(rows.items.some(r=>r.id===t.driver));assert.ok(!rows.items.some(r=>r.id===t.otherCampus));
 const p=await api('get_campus_member',[coord,true,t.driver]);assert.equal(p.vehicles[0].model,'Synthetic Car');assert.equal(p.histogram.length,5);assert.equal(p.ratingAverage,null);
 assert.equal(/email|phone|cnic|licence|address|cipher|reviewer_id|reviewee_id/.test(JSON.stringify(p)),false);
 await assert.rejects(api('get_campus_member',[foreign,true,t.driver]),{code:'42501'});await assert.rejects(api('get_campus_members',[coord,false,t.campus,'',null]),{code:'42501'});
 assert.equal((await api('get_campus_members',[admin,true,t.campus2,'',null])).items[0].id,t.otherCampus);
 assert.deepEqual((await api('get_campus_members',[coord,true,t.campus,'%',null])).items,[]);
}));
test('normal clients cannot execute staff operations or inspect private restriction receipts',()=>fixture(async()=>{
 for(const role of ['anon','authenticated'])for(const [name,args]of [['get_campus_members',[admin,true,t.campus,'',null]],['get_campus_member',[admin,true,t.driver]],['control_campus_member',[admin,true,id(950),t.driver,'suspend','Synthetic restriction reason.']],['get_campus_staff_directory',[admin,true,t.campus]],['resolve_member_control',[admin,true,id(950)]]])await assert.rejects(api(name,args,admin,role),{code:'42501'});
 await assert.rejects(api('get_campus_member',[t.alice,true,t.driver]),{code:'42501'});
}));
test('coordinator appoints and revokes only separate confirmed reviewers in its campus',()=>fixture(async()=>{
 const r=await assign(coord);assert.equal(r.active,true);assert.equal((await api('get_campus_staff_directory',[coord,true,t.campus])).find(a=>a.userId===candidate).canEdit,true);
 await assert.rejects(assign(coord,'coordinator'),{code:'42501'});await assert.rejects(assign(coord,'university_admin',t.campus2),{code:'42501'});await assert.rejects(assign(coord,'university_admin',t.campus,t.alice),{code:'42501'});await assert.rejects(assign(coord,'university_admin',t.campus,coord),{code:'42501'});
 await assign(coord,'university_admin',t.campus,candidate,id(961),false);assert.equal((await api('get_campus_staff_directory',[coord,true,t.campus])).find(a=>a.userId===candidate).active,false);
 assert.equal((await api('resolve_staff_workflow',[coord,true,id(961),'staff'])).found,true);
 await assign(admin,'coordinator',t.campus,candidate,id(962));await assert.rejects(assign(coord,'university_admin',t.campus,candidate,id(963)),{code:'42501'});
}));
test('account restriction is reasoned and idempotent, preserves records and prevents privilege revival on expiry',()=>fixture(async()=>{
 const result=await control();assert.deepEqual(await control(),result);await assert.rejects(control('restore'),{code:'23505'});
 assert.equal((await db.query('select verification_status from public.profiles where id=$1',[t.alice])).rows[0].verification_status,'suspended');
 const notice=await api('get_my_staff_notices',[],t.alice,'authenticated');assert.equal(notice[0].action,'suspend');assert.deepEqual(await api('get_my_staff_notices',[],t.bob,'authenticated'),[]);
 await db.query("update public.profiles set verification_valid_until=clock_timestamp()-interval '1 day' where id=$1",[t.alice]);await control('restore',coord,t.alice,id(951));
 assert.equal((await db.query('select verification_status from public.profiles where id=$1',[t.alice])).rows[0].verification_status,'rejected');
 assert.equal((await api('resolve_member_control',[coord,true,id(950)])).result.operationId,id(950));assert.deepEqual(await api('resolve_member_control',[foreign,true,id(950)]),{found:false});
}));
test('coordinator cannot override another administrator restriction, self-control or another campus',()=>fixture(async()=>{
 await control('suspend',admin);assert.equal((await api('get_campus_member',[coord,true,t.alice])).canRestore,false);assert.equal((await api('get_campus_member',[admin,true,t.alice])).canRestore,true);await assert.rejects(control('restore',coord,t.alice,id(951)),{code:'42501'});await control('restore',admin,t.alice,id(951));
 await assert.rejects(control('suspend',coord,t.otherCampus),{code:'42501'});await assert.rejects(control('suspend',t.alice,t.alice),{code:'42501'});
}));
test('driver revocation and permission to reapply never approve a driver or affect student approval',()=>fixture(async()=>{
 await control('revoke_driver',coord,t.driver);assert.equal((await db.query('select status from public.driver_credentials where user_id=$1',[t.driver])).rows[0].status,'revoked');
 assert.equal((await db.query('select verification_status from public.profiles where id=$1',[t.driver])).rows[0].verification_status,'verified');
 await control('allow_driver_reapply',coord,t.driver,id(951));assert.equal((await db.query('select status from public.driver_credentials where user_id=$1',[t.driver])).rows[0].status,'rejected');
 assert.equal((await db.query('select status from public.vehicles where id=$1',[t.car])).rows[0].status,'rejected');
}));
test('coordinator and administrator publish only their own official contact; student sees the fallback office',()=>fixture(async()=>{
 for(const who of [coord,admin]){const mine=await api('get_reviewer_support_contacts',[who,true]);assert.equal(mine.length,1);await api('set_reviewer_support_contact',[who,true,mine[0].assignmentId,'Synthetic support office','office@example.test','','','',true]);}
 let support=await api('get_my_verification_support',[],t.alice,'authenticated');assert.equal(support.handledBy,'university_admin');assert.equal(support.contacts.length,1);assert.equal(support.contacts[0].role,'coordinator');
 await db.query('update public.staff_assignments set is_active=false where user_id=$1',[t.reviewer]);support=await api('get_my_verification_support',[],t.alice,'authenticated');assert.equal(support.handledBy,'coordinator');
 await db.query('update public.staff_assignments set is_active=false where user_id=$1',[coord]);support=await api('get_my_verification_support',[],t.alice,'authenticated');assert.equal(support.handledBy,'system_admin');assert.equal(support.contacts[0].role,'system_admin');assert.equal(JSON.stringify(support).includes(admin),false);
}));
test('audit failure rolls back member restrictions and associated receipts',()=>fixture(async()=>{
 await db.exec("alter table public.audit_logs add constraint synthetic_control_failure check(action<>'staff.member_suspend') not valid");await assert.rejects(control(),{code:'23514'});
 assert.equal((await db.query('select verification_status from public.profiles where id=$1',[t.alice])).rows[0].verification_status,'verified');assert.deepEqual(await api('resolve_member_control',[coord,true,id(950)]),{found:false});
}));

test('students and drivers can read only their own trip profile with no staff controls',()=>fixture(async()=>{
 const own=await api('get_my_trip_profile',[],t.driver,'authenticated');assert.equal(own.id,t.driver);assert.equal(own.canControl,false);assert.equal(own.canRestore,false);assert.equal(own.driving,'verified');
 assert.equal((await api('get_my_trip_profile',[],t.alice,'authenticated')).id,t.alice);await assert.rejects(api('get_my_trip_profile',[],null,'anon'),{code:'42501'});
}));
