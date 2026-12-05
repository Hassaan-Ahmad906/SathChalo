import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { before,after,test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';
const db=new PGlite(),id=(n)=>`00000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
const[student,reviewer,foreign,coordinator,globalAdmin,expired,inactive,uni,otherUni,campus,otherCampus,vehicle,request,operation]=[1,3,4,5,6,7,8,11,12,21,22,31,41,51].map(id);
const kinds=['licence_front','licence_back','vehicle_registration','vehicle_photo'];
const checks={licence_identity_matches:true,licence_current:true,licence_class_permits_vehicle:true,vehicle_registration_valid:true,vehicle_evidence_matches:true,capacity_checked:true};
before(async()=>{for(const file of ['./auth-fixture.sql','./storage-fixture.sql',
 '../migrations/20261201000100_university_profile_foundation.sql','../migrations/20261201000200_private_student_verification.sql',
 '../migrations/20261201000300_verification_upload_admission.sql','../migrations/20261202000100_scoped_student_review.sql',
 '../migrations/20261204000100_staff_review_access.sql','../migrations/20261204000200_driver_vehicle_foundation.sql',
 '../migrations/20261204000300_private_driver_submission.sql','../migrations/20261204000400_scoped_driver_review.sql',
 '../migrations/20261204000500_staff_driver_access.sql'])await db.exec(await readFile(new URL(file,import.meta.url),'utf8'));});after(()=>db.close());
async function guard(run){await db.exec('savepoint op');try{const r=await run();await db.exec('release savepoint op');return r;}catch(error){await db.exec('rollback to savepoint op;release savepoint op');throw error;}}
async function asRole(role,run){return guard(async()=>{assert.ok(['anon','authenticated','service_role'].includes(role));await db.exec(`set local role ${role}`);try{return await run();}finally{await db.exec('reset role').catch(()=>{});}});}
const review=(extra={},role='service_role')=>{const p={operation,request,reviewer,mfa:true,decision:'verified',reason:null,checks,types:['car'],capacity:3,...extra};return asRole(role,()=>db.query('select public.review_driver_verification($1,$2,$3,$4::boolean,$5,$6,$7::jsonb,$8::text[],$9::integer) as id',[p.operation,p.request,p.reviewer,p.mfa,p.decision,p.reason,JSON.stringify(p.checks),p.types,p.capacity]));};
async function fixture(run){await db.exec('begin');try{
 for(const[index,user]of[student,reviewer,foreign,coordinator,globalAdmin,expired,inactive].entries())await db.query('insert into auth.users values($1,$2)',[user,`driver-review-${index}@example.test`]);
 await db.query("insert into public.universities(id,slug,name,is_active) values($1,'demo','Demo University',true),($2,'foreign','Foreign University',true)",[uni,otherUni]);
 await db.query("insert into public.campuses(id,university_id,slug,name,city,is_active) values($1,$2,'main','Demo Main','Lahore',true),($3,$4,'main','Foreign Main','Karachi',true)",[campus,uni,otherCampus,otherUni]);
 await db.query("insert into public.profiles(id,university_id,campus_id,full_name,student_no,verification_status,verified_by,verified_at,verification_valid_until) values($1,$2,$3,'Demo Student','ROLL-1','verified',$4,now(),now()+interval '90 days')",[student,uni,campus,reviewer]);
 await db.query("insert into public.driver_credentials(user_id,university_id,campus_id,licence_class,expires_on,status) values($1,$2,$3,'Motorcar','2099-06-30','pending')",[student,uni,campus]);
 await db.query("insert into public.vehicles(id,driver_id,university_id,campus_id,vehicle_type,model,color,passenger_capacity,status) values($1,$2,$3,$4,'car','Demo Car','White',3,'pending')",[vehicle,student,uni,campus]);
 await db.query("insert into public.driver_verification_requests(id,user_id,vehicle_id,university_id,campus_id,licence_class,expires_on,vehicle_type,model,color,passenger_capacity) values($1,$2,$3,$4,$5,'Motorcar','2099-06-30','car','Demo Car','White',3)",[request,student,vehicle,uni,campus]);
 await db.query('insert into sathchalo_private.driver_private_details values($1,$2,1)',[request,new Uint8Array(96).fill(19)]);
 for(const kind of kinds){const path=`driver/${request}/${kind}.jpg`;await db.query('insert into sathchalo_private.driver_documents values($1,$2,$3,$4,$5)',[request,kind,path,'image/jpeg',10000]);await db.query("insert into storage.objects values('verification-evidence',$1,$2::jsonb)",[path,JSON.stringify({mimetype:'image/jpeg',size:10000})]);}
 for(const[user,role,university,scope,active,until]of[[reviewer,'university_admin',uni,campus,true,null],[foreign,'university_admin',otherUni,otherCampus,true,null],[coordinator,'coordinator',uni,campus,true,null],[globalAdmin,'system_admin',null,null,true,null],[expired,'university_admin',uni,campus,true,new Date(Date.now()-60000).toISOString()],[inactive,'university_admin',uni,campus,false,null]])await db.query('insert into public.staff_assignments(user_id,role,university_id,campus_id,is_active,expires_at) values($1,$2,$3,$4,$5,$6)',[user,role,university,scope,active,until]);
 await run();
}finally{await db.exec('rollback');}}
test('driver decisions require trusted MFA, service execution, current campus authority and a different reviewer',()=>fixture(async()=>{
 for(const role of ['anon','authenticated'])await assert.rejects(review({},role),{code:'42501'});
 for(const mfa of [false,null])await assert.rejects(review({mfa}),{code:'42501'});
 for(const actor of [foreign,coordinator,globalAdmin,expired,inactive])await assert.rejects(review({reviewer:actor}),{code:'42501'});
 await db.query("insert into public.staff_assignments(user_id,role,university_id,campus_id) values($1,'university_admin',$2,$3)",[student,uni,campus]);await assert.rejects(review({reviewer:student}),{code:'42501'});
}));
test('approval atomically grants only reviewed driver/vehicle permissions, caps capacity and schedules evidence retention',()=>fixture(async()=>{
 assert.equal((await review({capacity:2})).rows[0].id,operation);
 assert.deepEqual((await db.query('select status,approved_vehicle_types,verified_by from public.driver_credentials')).rows,[{status:'verified',approved_vehicle_types:['car'],verified_by:reviewer}]);
 assert.deepEqual((await db.query('select status,passenger_capacity,verified_by from public.vehicles')).rows,[{status:'verified',passenger_capacity:2,verified_by:reviewer}]);
 assert.equal((await db.query('select verification_status from public.profiles')).rows[0].verification_status,'verified');
 assert.equal((await db.query('select sathchalo_private.driver_is_eligible($1,$2) as allowed',[student,vehicle])).rows[0].allowed,true);
 const retention=(await db.query("select evidence_delete_after-reviewed_at>=interval '30 days' as scheduled,retention_hold from sathchalo_private.driver_review_decisions")).rows[0];assert.equal(retention.scheduled,true);assert.equal(retention.retention_hold,false);
 assert.deepEqual((await db.query('select action,reason from public.audit_logs')).rows,[{action:'driver_verification.verified',reason:'licence_and_vehicle_checked'}]);
}));
test('rejection requires allowlisted actionable guidance and preserves student passenger approval',()=>fixture(async()=>{
 const rejection={decision:'rejected',reason:'unreadable_licence',checks:{},types:null,capacity:null};
 for(const reason of [null,'unknown','PRIVATE PLATE DETAIL'])await assert.rejects(review({...rejection,reason}),{code:'22023'});
 await review(rejection);assert.equal((await db.query('select status from public.driver_credentials')).rows[0].status,'rejected');assert.equal((await db.query('select status from public.vehicles')).rows[0].status,'rejected');
 assert.match((await db.query('select review_reason from public.driver_verification_requests')).rows[0].review_reason,/both sides/);
 assert.equal((await db.query('select verification_status from public.profiles')).rows[0].verification_status,'verified');
}));
test('retry is idempotent but altered operation, reviewer or payload cannot replace a completed decision',()=>fixture(async()=>{
 await review();await review();assert.equal((await db.query('select count(*)::int as n from public.audit_logs')).rows[0].n,1);
 for(const change of [{operation:id(999)},{capacity:2},{types:['car','motorcycle']},{checks:{...checks,capacity_checked:false}}])await assert.rejects(review(change),{code:'22023'});
 await db.query('update public.staff_assignments set is_active=false where user_id=$1',[reviewer]);await assert.rejects(review(),{code:'42501'});
}));
test('each manual check, permitted category and non-inflated capacity is mandatory',()=>fixture(async()=>{
 for(const key of Object.keys(checks))await assert.rejects(review({checks:{...checks,[key]:false}}),{code:'22023'});
 for(const change of [{checks:{}},{checks:{...checks,extra:true}},{checks:{...checks,licence_current:'true'}},{types:[]},{types:['car','car']},{types:['unknown']},{types:['motorcycle']},{types:[null]},{capacity:0},{capacity:4},{capacity:null}])await assert.rejects(review(change),{code:'22023'});
 assert.equal((await db.query('select count(*)::int as n from sathchalo_private.driver_review_decisions')).rows[0].n,0);
}));
test('every evidence kind, actual stored object and sealed detail must exist to approve',()=>fixture(async()=>{
 for(const kind of kinds){await db.exec('savepoint remove');await db.query('delete from sathchalo_private.driver_documents where request_id=$1 and kind=$2',[request,kind]);await assert.rejects(review(),{code:'22023'});await db.exec('rollback to savepoint remove;release savepoint remove');}
 await db.exec('savepoint remove');await db.query('delete from sathchalo_private.driver_private_details where request_id=$1',[request]);await assert.rejects(review(),{code:'22023'});await db.exec('rollback to savepoint remove;release savepoint remove');
 await db.query('delete from storage.objects where name=$1',[`driver/${request}/vehicle_photo.jpg`]);await assert.rejects(review(),{code:'22023'});
}));
test('expiry, changed snapshots, inactive catalog and suspended student fail closed',()=>fixture(async()=>{
 for(const sql of ["update public.driver_credentials set expires_on='2000-01-01'", "update public.vehicles set model='Changed'", "update public.driver_verification_requests set status='rejected'"]){await db.exec('savepoint change');await db.exec(sql);await assert.rejects(review(),{code:'22023'});await db.exec('rollback to savepoint change;release savepoint change');}
 for(const sql of ["update public.campuses set is_active=false", "update public.profiles set verification_status='suspended'"]){await db.exec('savepoint change');await db.exec(sql);await assert.rejects(review(),{code:'42501'});await db.exec('rollback to savepoint change;release savepoint change');}
 assert.equal((await db.query('select count(*)::int as n from public.audit_logs')).rows[0].n,0);
}));
test('private decision rows remain inaccessible even to direct service-role queries',()=>fixture(async()=>{
 await review();for(const role of ['anon','authenticated','service_role'])await assert.rejects(asRole(role,()=>db.query('select * from sathchalo_private.driver_review_decisions')),{code:'42501'});
}));

function access(operation='application',options={}){
 const p={actor:reviewer,mfa:true,request,kind:'licence_front',role:'service_role',...options};
 const sql=operation==='queue'?'select public.get_driver_review_queue($1,$2::boolean) as data':operation==='application'
  ?'select public.open_driver_review($1,$2::boolean,$3) as data':'select public.open_driver_review_document($1,$2::boolean,$3,$4) as data';
 return asRole(p.role,()=>db.query(sql,[p.actor,p.mfa,...(operation==='queue'?[]:[p.request]),...(operation==='document'?[p.kind]:[])]));
}
test('driver private access RPCs are service-only and their guard/audit helpers are not exposed',()=>fixture(async()=>{
 for(const role of ['anon','authenticated'])for(const operation of ['queue','application','document'])await assert.rejects(access(operation,{role}),{code:'42501'});
 for(const role of ['anon','authenticated','service_role']){
  await assert.rejects(asRole(role,()=>db.query('select sathchalo_private.driver_review_accessible($1,true,$2)',[reviewer,request])),{code:'42501'});
  await assert.rejects(asRole(role,()=>db.query("select sathchalo_private.audit_driver_review_access($1,$2,'forged','forged')",[reviewer,request])),{code:'42501'});
 }
}));
test('driver queue exposes only authorized matching pending metadata, excluding own and foreign campus requests',()=>fixture(async()=>{
 const queue=(await access('queue')).rows[0].data;assert.equal(queue.allowed,true);assert.equal(queue.items.length,1);
 assert.deepEqual(Object.keys(queue.items[0]).sort(),['campusName','fullName','requestId','studentNo','submittedAt','universityName'].sort());
 assert.equal(queue.items[0].requestId,request);assert.deepEqual((await access('queue',{actor:foreign})).rows[0].data,{allowed:true,items:[]});
 await db.query("insert into public.staff_assignments(user_id,role,university_id,campus_id) values($1,'university_admin',$2,$3)",[student,uni,campus]);
 assert.deepEqual((await access('queue',{actor:student})).rows[0].data,{allowed:true,items:[]});
}));
test('authorized driver material and canonical document metadata return only to the trusted service with audited reads',()=>fixture(async()=>{
 const data=(await access()).rows[0].data;assert.equal(data.allowed,true);assert.equal(data.ownerId,student);assert.equal(data.vehicleId,vehicle);
 assert.equal(data.sealedDetails,'13'.repeat(96));assert.equal(data.licenceClass,'Motorcar');assert.deepEqual([...data.documentKinds].sort(),[...kinds].sort());
 assert.deepEqual((await access('document')).rows[0].data,{allowed:true,kind:'licence_front',path:`driver/${request}/licence_front.jpg`,mimeType:'image/jpeg',size:10000});
 assert.deepEqual((await db.query('select action from public.audit_logs order by created_at')).rows,[{action:'driver_verification.details_viewed'},{action:'driver_verification.document_viewed'}]);
}));
test('driver read denials persist audits without leaking metadata for wrong role, campus, assurance, self or arbitrary paths',()=>fixture(async()=>{
 for(const options of [{actor:foreign},{actor:coordinator},{actor:globalAdmin},{actor:expired},{actor:inactive},{mfa:false},{request:id(999)}])assert.deepEqual((await access('application',options)).rows[0].data,{allowed:false});
 assert.deepEqual((await access('document',{kind:'../../private'})).rows[0].data,{allowed:false});
 await db.query("insert into public.staff_assignments(user_id,role,university_id,campus_id) values($1,'university_admin',$2,$3)",[student,uni,campus]);assert.deepEqual((await access('application',{actor:student})).rows[0].data,{allowed:false});
 assert.equal((await db.query("select count(*)::int as n from public.audit_logs where action='driver_verification.access_denied'")).rows[0].n,9);
}));
test('revocation, changed snapshots, suspended student, missing ciphertext and completed review invalidate private access',()=>fixture(async()=>{
 for(const sql of ["update public.staff_assignments set is_active=false", "update public.campuses set is_active=false", "update public.profiles set verification_status='suspended'",
  "update public.vehicles set model='Changed'", "update public.driver_credentials set licence_class='Changed'", "delete from sathchalo_private.driver_private_details"]){
  await db.exec('savepoint change');await db.exec(sql);assert.deepEqual((await access()).rows[0].data,{allowed:false});await db.exec('rollback to savepoint change;release savepoint change');
 }
 await review();assert.deepEqual((await access()).rows[0].data,{allowed:false});assert.deepEqual((await access('document')).rows[0].data,{allowed:false});
}));
test('a licence that expires while pending remains inspectable for rejection while approval stays denied',()=>fixture(async()=>{
 await db.exec("update public.driver_credentials set expires_on='2000-01-01';update public.driver_verification_requests set expires_on='2000-01-01'");
 assert.equal((await access()).rows[0].data.allowed,true);assert.equal((await access('document')).rows[0].data.allowed,true);
 await assert.rejects(review(),{code:'22023'});
 await review({decision:'rejected',reason:'expired_licence',checks:{},types:null,capacity:null});
 assert.deepEqual((await access()).rows[0].data,{allowed:false});
}));
