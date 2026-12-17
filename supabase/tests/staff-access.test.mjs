import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { before,after,test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';
const db=new PGlite();
const id=(n)=>`00000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
const [student,other,reviewer,foreign,coordinator,global,expired]=[1,2,3,4,5,6,7].map(id);
const [university,campus,otherUniversity,otherCampus,request,otherRequest]=[11,21,12,22,31,32].map(id);
before(async()=>{for(const file of ['./auth-fixture.sql','./storage-fixture.sql',
  '../migrations/20261201000100_university_profile_foundation.sql','../migrations/20261201000200_private_student_verification.sql',
  '../migrations/20261201000300_verification_upload_admission.sql','../migrations/20261202000100_scoped_student_review.sql',
  '../migrations/20261204000100_staff_review_access.sql'])await db.exec(await readFile(new URL(file,import.meta.url),'utf8'));});
after(()=>db.close());
async function fixture(run){await db.exec('begin');try{
  for(const [i,user]of[student,other,reviewer,foreign,coordinator,global,expired].entries())await db.query('insert into auth.users values($1,$2)',[user,`synthetic-${i}@example.test`]);
  await db.query("insert into public.universities(id,slug,name,is_active) values($1,'north','Demo North',true),($2,'south','Demo South',true)",[university,otherUniversity]);
  await db.query("insert into public.campuses(id,university_id,slug,name,city,is_active) values($1,$2,'main','North Campus','Lahore',true),($3,$4,'main','South Campus','Karachi',true)",[campus,university,otherCampus,otherUniversity]);
  await db.query("insert into public.profiles(id,university_id,campus_id,full_name,student_no,verification_status) values($1,$2,$3,'Student Demo','ROLL-1','pending'),($4,$5,$6,'Other Demo','ROLL-2','pending')",[student,university,campus,other,otherUniversity,otherCampus]);
  await db.query('insert into public.verification_requests(id,user_id,university_id,campus_id) values($1,$2,$3,$4),($5,$6,$7,$8)',[request,student,university,campus,otherRequest,other,otherUniversity,otherCampus]);
  await db.query('insert into sathchalo_private.private_identities(user_id,sealed_identity,cnic_digest,key_version) values($1,$2,$3,1)',[student,new Uint8Array(96).fill(10),new Uint8Array(32).fill(1)]);
  await db.query("insert into sathchalo_private.verification_documents(request_id,kind,private_path,mime_type,file_size) values($1,'cnic_front',$2,'image/jpeg',10000)",[request,`${request}/cnic_front.jpg`]);
  for(const[user,role,uni,site,expiry]of[[reviewer,'university_admin',university,campus,null],[foreign,'university_admin',otherUniversity,otherCampus,null],
    [coordinator,'coordinator',university,campus,null],[global,'system_admin',null,null,null],[expired,'university_admin',university,campus,new Date(Date.now()-60000).toISOString()]])
    await db.query('insert into public.staff_assignments(user_id,role,university_id,campus_id,expires_at) values($1,$2,$3,$4,$5)',[user,role,uni,site,expiry]);
  await run();
}finally{await db.exec('rollback');}}
async function asRole(role,run){await db.exec('savepoint api_action');try{await db.exec(`set local role ${role}`);const result=await run();await db.exec('reset role; release savepoint api_action');return result;}catch(error){await db.exec('rollback to savepoint api_action; release savepoint api_action');throw error;}}
const queue=(user=reviewer,mfa=true,role='service_role')=>asRole(role,()=>db.query('select public.get_student_review_queue($1,$2) result',[user,mfa])).then(r=>r.rows[0].result);
const application=(user=reviewer,mfa=true,req=request,role='service_role')=>asRole(role,()=>db.query('select public.open_student_review($1,$2,$3) result',[user,mfa,req])).then(r=>r.rows[0].result);
const document=(user=reviewer,mfa=true,req=request,kind='cnic_front',role='service_role')=>asRole(role,()=>db.query('select public.open_student_review_document($1,$2,$3,$4) result',[user,mfa,req,kind])).then(r=>r.rows[0].result);

test('queue/private reads are service-only, with private helpers inaccessible to API roles',()=>fixture(async()=>{
  for(const role of['anon','authenticated'])for(const action of[()=>queue(reviewer,true,role),()=>application(reviewer,true,request,role),()=>document(reviewer,true,request,'cnic_front',role)])await assert.rejects(action(),{code:'42501'});
  await assert.rejects(asRole('service_role',()=>db.query('select sathchalo_private.student_review_accessible($1,true,$2)',[reviewer,request])),{code:'42501'});
}));
test('queue includes only pending matching-campus applications and no private identity/path data',()=>fixture(async()=>{
  const result=await queue();assert.equal(result.allowed,true);assert.equal(result.items.length,1);assert.equal(result.items[0].requestId,request);
  assert.deepEqual(Object.keys(result.items[0]).sort(),['requestId','fullName','studentNo','campusName','universityName','submittedAt'].sort());
  assert.equal((await queue(foreign)).items[0].requestId,otherRequest);
  for(const user of[coordinator,global,expired,student])assert.deepEqual(await queue(user),{allowed:false});
  assert.deepEqual(await queue(reviewer,false),{allowed:false});
}));
test('authorized identity/document reads return only server material and persist access audits',()=>fixture(async()=>{
  const result=await application();assert.equal(result.allowed,true);assert.equal(result.studentId,student);assert.equal(result.keyVersion,1);assert.match(result.sealedIdentity,/^[0-9a-f]+$/);assert.deepEqual(result.documentKinds,['cnic_front']);
  assert.deepEqual(await document(),{allowed:true,kind:'cnic_front',path:`${request}/cnic_front.jpg`,mimeType:'image/jpeg',size:10000});
  const logs=(await db.query('select action,reason from public.audit_logs order by action')).rows;
  assert.deepEqual(logs,[{action:'student_verification.document_viewed',reason:'cnic_front'},{action:'student_verification.identity_viewed',reason:'manual_enrollment_review'}]);
}));
test('foreign campus, self, missing MFA, wrong role and arbitrary file kinds deny and audit without leaking metadata',()=>fixture(async()=>{
  for(const user of[foreign,coordinator,global,expired,student]){assert.deepEqual(await application(user),{allowed:false});assert.deepEqual(await document(user),{allowed:false});}
  assert.deepEqual(await application(reviewer,false),{allowed:false});assert.deepEqual(await document(reviewer,false),{allowed:false});
  assert.deepEqual(await application(reviewer,true,id(999)),{allowed:false});assert.deepEqual(await document(reviewer,true,request,'../../private'),{allowed:false});
  assert.deepEqual(await document(reviewer,true,request,'student_card_back'),{allowed:false});
  const logs=(await db.query("select action,reason from public.audit_logs")).rows;assert.equal(logs.length,15);assert.ok(logs.every(r=>r.action==='student_verification.access_denied'&&!r.reason.includes('private')));
}));
test('revocation, inactive catalog, changed campus and completed/suspended application deny subsequent access',()=>fixture(async()=>{
  await db.query('update public.staff_assignments set is_active=false where user_id=$1',[reviewer]);assert.deepEqual(await application(),{allowed:false});
  await db.query('update public.staff_assignments set is_active=true where user_id=$1',[reviewer]);
  await db.query('update public.campuses set is_active=false where id=$1',[campus]);assert.deepEqual(await document(),{allowed:false});
  await db.query('update public.campuses set is_active=true where id=$1',[campus]);
  await db.query("update public.profiles set verification_status='suspended' where id=$1",[student]);assert.deepEqual(await application(),{allowed:false});
  await db.query("update public.profiles set verification_status='pending',university_id=$2,campus_id=$3 where id=$1",[student,otherUniversity,otherCampus]);assert.deepEqual(await document(),{allowed:false});assert.equal((await queue()).items.length,0);
}));
test('self-review remains denied even with a real campus assignment, and missing/completed evidence is unavailable',()=>fixture(async()=>{
  await db.query("insert into public.staff_assignments(user_id,role,university_id,campus_id) values($1,'university_admin',$2,$3)",[student,university,campus]);
  assert.deepEqual(await application(student),{allowed:false});assert.deepEqual(await document(student),{allowed:false});assert.equal((await queue(student)).items.length,0);
  await db.query("update public.verification_requests set status='verified' where id=$1",[request]);assert.deepEqual(await application(),{allowed:false});assert.deepEqual(await document(),{allowed:false});
  await db.query("update public.verification_requests set status='pending' where id=$1",[request]);
  await db.query('delete from sathchalo_private.private_identities where user_id=$1',[student]);assert.deepEqual(await application(),{allowed:false});
}));
