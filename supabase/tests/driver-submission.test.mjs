import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { before,after,test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';
const db=new PGlite(),id=(n)=>`00000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
const [alice,bob,reviewer,uni,campus,car,otherCar]=[1,2,3,11,21,31,32].map(id),sealed=new Uint8Array(96).fill(17);
const kinds=['licence_front','licence_back','vehicle_registration','vehicle_photo'];
before(async()=>{
 for(const file of ['./auth-fixture.sql','./storage-fixture.sql',
 '../migrations/20261201000100_university_profile_foundation.sql','../migrations/20261201000200_private_student_verification.sql',
 '../migrations/20261201000300_verification_upload_admission.sql','../migrations/20261202000100_scoped_student_review.sql',
 '../migrations/20261204000100_staff_review_access.sql','../migrations/20261204000200_driver_vehicle_foundation.sql',
 '../migrations/20261204000300_private_driver_submission.sql'])await db.exec(await readFile(new URL(file,import.meta.url),'utf8'));
});after(()=>db.close());
async function guard(run){await db.exec('savepoint operation');try{const result=await run();await db.exec('release savepoint operation');return result;}catch(error){await db.exec('rollback to savepoint operation;release savepoint operation');throw error;}}
async function api(role,user,run){return guard(async()=>{assert.ok(['anon','authenticated','service_role'].includes(role));await db.exec(`set local role ${role}`);await db.query("select set_config('request.jwt.claim.sub',$1,true)",[user??'']);try{return await run();}finally{await db.exec('reset role').catch(()=>{});}});}
async function fixture(run){await db.exec('begin');try{
 for(const [index,user]of[alice,bob,reviewer].entries())await db.query('insert into auth.users values($1,$2)',[user,`driver-upload-${index}@example.test`]);
 await db.query("insert into public.universities(id,slug,name,is_active) values($1,'demo','Demo University',true)",[uni]);
 await db.query("insert into public.campuses(id,university_id,slug,name,city,is_active) values($1,$2,'main','Demo Campus','Lahore',true)",[campus,uni]);
 for(const[user,vehicle]of[[alice,car],[bob,otherCar]]){
  await db.query("insert into public.profiles(id,university_id,campus_id,full_name,student_no,verification_status,verified_by,verified_at,verification_valid_until) values($1::uuid,$2,$3,'Demo Student',($1::uuid)::text,'verified',$4,now(),now()+interval '90 days')",[user,uni,campus,reviewer]);
  await db.query("insert into public.driver_credentials(user_id,university_id,campus_id,licence_class,expires_on) values($1,$2,$3,'Motorcar','2099-06-30')",[user,uni,campus]);
  await db.query("insert into public.vehicles(id,driver_id,university_id,campus_id,vehicle_type,model,color,passenger_capacity) values($1,$2,$3,$4,'car','Demo Car','White',3)",[vehicle,user,uni,campus]);
 }await run();
}finally{await db.exec('rollback');}}
const begin=(user=alice,vehicle=car,role='service_role')=>api(role,user,()=>db.query('select public.begin_driver_verification_upload($1,$2) as data',[user,vehicle]));
const admit=async()=>(await begin()).rows[0].data.requestId;
const submit=(request,user=alice,vehicle=car,bytes=sealed,version=1,role='service_role')=>api(role,user,()=>db.query('select public.submit_driver_verification($1,$2,$3,$4,$5::smallint) as id',[request,user,vehicle,bytes,version]));
const abort=(request,user=alice)=>api('service_role',user,()=>db.query('select public.abort_driver_verification_upload($1,$2) as safe',[request,user]));
async function photo(request,kind){await db.query("insert into storage.objects values('verification-evidence',$1,$2::jsonb)",[`driver/${request}/${kind}.jpg`,JSON.stringify({mimetype:'image/jpeg',size:10000})]);}
async function photos(request){for(const kind of kinds)await photo(request,kind);}

test('driver admission and finalization are service-only with bounded server-owned attempts',()=>fixture(async()=>{
 for(const role of ['anon','authenticated']){await assert.rejects(begin(alice,car,role),{code:'42501'});await assert.rejects(submit(id(99),alice,car,sealed,1,role),{code:'42501'});}
 const result=(await begin()).rows[0].data;assert.match(result.requestId,/^[0-9a-f-]{36}$/);assert.equal(result.snapshot.licenceClass,'Motorcar');assert.equal(result.snapshot.passengerCapacity,3);
 await assert.rejects(begin(),{code:'P0001'});await assert.rejects(begin(alice,otherCar),{code:'22023'});
 assert.equal((await db.query("select round(extract(epoch from expires_at-created_at))::int as seconds from sathchalo_private.driver_upload_attempts")).rows[0].seconds,300);
}));
test('complete evidence atomically stores ciphertext and locks driver/vehicle without changing student verification',()=>fixture(async()=>{
 const request=await admit();await photos(request);assert.equal((await submit(request)).rows[0].id,request);
 assert.equal((await db.query('select status from public.driver_credentials where user_id=$1',[alice])).rows[0].status,'pending');
 assert.equal((await db.query('select status from public.vehicles where id=$1',[car])).rows[0].status,'pending');
 assert.equal((await db.query('select verification_status from public.profiles where id=$1',[alice])).rows[0].verification_status,'verified');
 assert.equal((await db.query('select count(*)::int as n from sathchalo_private.driver_documents')).rows[0].n,4);
 assert.deepEqual(new Uint8Array((await db.query('select sealed_details from sathchalo_private.driver_private_details')).rows[0].sealed_details),sealed);
 await assert.rejects(api('authenticated',alice,()=>db.query("select public.save_driver_draft('Changed','2099-06-30')")),{code:'42501'});
 await assert.rejects(api('authenticated',alice,()=>db.query("select public.save_vehicle_draft($1,'car','Changed','White',3)",[car])),{code:'42501'});
}));
test('idempotent submission audits once and abort cannot authorize deletion after an uncertain commit',()=>fixture(async()=>{
 const request=await admit();await photos(request);await submit(request);await submit(request);
 assert.equal((await db.query('select count(*)::int as n from public.audit_logs')).rows[0].n,1);
 assert.equal((await abort(request)).rows[0].safe,false);
 await assert.rejects(submit(request,alice,car,new Uint8Array(96).fill(18)),{code:'22023'});
 await assert.rejects(submit(request,bob,otherCar),{code:'22023'});
 assert.equal((await db.query('select count(*)::int as n from public.driver_verification_requests')).rows[0].n,1);
}));
test('every required side, size, MIME and canonical path is validated with complete rollback',()=>fixture(async()=>{
 const request=await admit();await photos(request);
 for(const kind of kinds){await db.query('delete from storage.objects where name=$1',[`driver/${request}/${kind}.jpg`]);await assert.rejects(submit(request),{code:'22023'});await photo(request,kind);}
 for(const metadata of [{mimetype:'image/jpeg',size:500001},{mimetype:'text/plain',size:100},{mimetype:'image/jpeg',size:'wrong'}]){
  await db.query('update storage.objects set metadata=$1::jsonb where name=$2',[JSON.stringify(metadata),`driver/${request}/licence_front.jpg`]);await assert.rejects(submit(request),{code:'22023'});
 }
 await db.query('update storage.objects set metadata=$1::jsonb where name=$2',[JSON.stringify({mimetype:'image/jpeg',size:10000}),`driver/${request}/licence_front.jpg`]);
 await db.query('update storage.objects set name=$1 where name=$2',[`driver/${request}/extra/licence_front.jpg`,`driver/${request}/licence_front.jpg`]);await assert.rejects(submit(request),{code:'22023'});
 assert.equal((await db.query('select count(*)::int as n from public.driver_verification_requests')).rows[0].n,0);
 assert.equal((await db.query('select count(*)::int as n from public.audit_logs')).rows[0].n,0);
 assert.equal((await db.query('select status from public.driver_credentials where user_id=$1',[alice])).rows[0].status,'draft');
}));
test('metadata edits and revoked eligibility between admission and submission invalidate the attempt',()=>fixture(async()=>{
 const request=await admit();await photos(request);
 for(const sql of ["update public.driver_credentials set licence_class='Changed' where user_id=$1", "update public.vehicles set model='Changed' where driver_id=$1", "update public.profiles set verification_status='suspended' where id=$1", "update public.driver_credentials set status='revoked' where user_id=$1"]){
  await db.exec('savepoint change');await db.query(sql,[alice]);await assert.rejects(submit(request),{code:'22023'});await db.exec('rollback to savepoint change;release savepoint change');
 }
 await db.query('update public.campuses set is_active=false where id=$1',[campus]);await assert.rejects(submit(request),{code:'22023'});
}));
test('failed, expired, unknown and unbound attempts cannot finalize or delete another account evidence',()=>fixture(async()=>{
 const request=await admit();await photos(request);
 assert.equal((await abort(request,bob)).rows[0].safe,false);assert.equal((await abort(id(999))).rows[0].safe,false);
 await db.query("update sathchalo_private.driver_upload_attempts set expires_at=now()-interval '1 second' where request_id=$1",[request]);await assert.rejects(submit(request),{code:'22023'});
 assert.equal((await abort(request)).rows[0].safe,true);assert.equal((await abort(request)).rows[0].safe,true);await assert.rejects(submit(request),{code:'22023'});
}));
test('cooldown and hourly admission budget remain enforced after failures across workers',()=>fixture(async()=>{
 for(let index=0;index<5;index++){const request=await admit();await abort(request);await assert.rejects(begin(),{code:'P0001'});await db.query("update sathchalo_private.driver_upload_attempts set created_at=now()-interval '2 minutes' where request_id=$1",[request]);}
 await assert.rejects(begin(),{code:'P0001'});
}));
test('owners read only request status/metadata; private details and Storage stay inaccessible despite permissive policies',()=>fixture(async()=>{
 const request=await admit();await photos(request);await submit(request);
 assert.equal((await api('authenticated',alice,()=>db.query('select id,status from public.driver_verification_requests'))).rows.length,1);
 assert.equal((await api('authenticated',bob,()=>db.query('select id from public.driver_verification_requests'))).rows.length,0);
 for(const role of ['anon','authenticated','service_role'])for(const table of ['driver_private_details','driver_documents','driver_upload_attempts'])await assert.rejects(api(role,alice,()=>db.query(`select * from sathchalo_private.${table}`)),{code:'42501'});
 assert.equal((await api('authenticated',alice,()=>db.query("select name from storage.objects where bucket_id='verification-evidence'"))).rows.length,0);
 await assert.rejects(api('authenticated',alice,()=>db.query("update public.driver_verification_requests set status='verified'")),{code:'42501'});
}));
