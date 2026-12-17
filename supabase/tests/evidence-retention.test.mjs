import assert from 'node:assert/strict';import{before,after,test}from'node:test';import{PGlite}from'@electric-sql/pglite';
import{schemaSQL,fixtureSQL,ids as t,id}from'./booking-fixture.mjs';
const db=new PGlite(),key='a'.repeat(64),req=id(101),driverReq=id(102);before(async()=>db.exec(await schemaSQL()));after(()=>db.close());
async function guard(run){await db.exec('savepoint op');try{const r=await run();await db.exec('release savepoint op');return r;}catch(e){await db.exec('rollback to savepoint op;release savepoint op');throw e;}}
async function rpc(name,args=[],role='service_role'){return guard(async()=>{await db.exec('set local role '+role);const r=await db.query('select public.'+name+'('+args.map((_,i)=>'$'+(i+1)).join(',')+') r',args);await db.exec('reset role');return r.rows[0].r;});}
async function fixture(run){await db.exec('begin');try{await db.exec(fixtureSQL());
 await db.query("insert into public.verification_requests(id,user_id,university_id,campus_id,status) values($1,$2,$3,$4,'verified')",[req,t.alice,t.university,t.campus]);
 await db.query("insert into sathchalo_private.student_review_decisions(operation_id,request_id,reviewer_id,decision,checks,card_back_required,valid_until,reviewed_at,evidence_delete_after) values($1,$2,$3,'verified','{}',false,'2099-01-01',now()-interval '31 days',now()-interval '1 day')",[id(201),req,t.reviewer]);
 await db.query("insert into sathchalo_private.verification_documents(request_id,kind,private_path,mime_type,file_size) values($1,'cnic_front',$2,'image/jpeg',100)",[req,req+'/cnic_front.jpg']);
 await db.query("insert into storage.objects values('verification-evidence',$1,'{}')",[req+'/cnic_front.jpg']);
 await db.query("insert into public.driver_verification_requests(id,user_id,vehicle_id,university_id,campus_id,status,licence_class,expires_on,vehicle_type,model,color,passenger_capacity) values($1,$2,$3,$4,$5,'verified','Motorcar','2099-01-01','car','Synthetic Car','White',3)",[driverReq,t.driver,t.car,t.university,t.campus]);
 await db.query("insert into sathchalo_private.driver_review_decisions(operation_id,request_id,reviewer_id,decision,checks,approved_vehicle_types,approved_capacity,reviewed_at,evidence_delete_after) values($1,$2,$3,'verified','{}',array['car'],3,now()-interval '31 days',now()-interval '1 day')",[id(202),driverReq,t.reviewer]);
 await db.query("insert into sathchalo_private.driver_documents(request_id,kind,private_path,mime_type,file_size) values($1,'vehicle_photo',$2,'image/png',100)",[driverReq,'driver/'+driverReq+'/vehicle_photo.png']);
 await db.query("insert into storage.objects values('verification-evidence',$1,'{}')",['driver/'+driverReq+'/vehicle_photo.png']);
 await db.query("update sathchalo_private.retention_control set enabled=true,proof_hash=sha256(convert_to($1,'UTF8')),proof_until=now()+interval '30 seconds' where id=1",[key]);await run();
 }finally{await db.exec('rollback');}}
const claim=(value=key,role)=>rpc('claim_evidence_retention',[value],role);
test('only reviewed due unheld student and driver paths enter a one-use bounded private claim',()=>fixture(async()=>{
 const work=await claim();assert.equal(work.jobs.length,2);assert.ok(work.jobs.some(j=>j.kind==='student'));assert.ok(work.jobs.some(j=>j.paths[0]==='driver/'+driverReq+'/vehicle_photo.png'));assert.match(work.lease,/^[a-f0-9-]{36}$/);
 await assert.rejects(claim(),{code:'42501'});
 assert.ok(!JSON.stringify(work).includes('@example.test'));
}));
test('pending, held, not-yet-thirty-day and previously purged evidence is never claimed',()=>fixture(async()=>{
 for(const sql of ["update public.verification_requests set status='pending'",'update sathchalo_private.student_review_decisions set retention_hold=true',
   "update sathchalo_private.student_review_decisions set reviewed_at=now()-interval '29 days'",'update sathchalo_private.student_review_decisions set evidence_purged_at=now()']){
   await db.exec('savepoint exclusion');await db.exec(sql);assert.equal((await claim()).jobs.some(j=>j.kind==='student'),false);await db.exec('rollback to savepoint exclusion;release savepoint exclusion');
 }
}));
test('completion checks actual object absence, bound proof/lease and final review before one atomic audit',()=>fixture(async()=>{
 const work=await claim();const args=[key,work.lease,'student',req];assert.equal(await rpc('finish_evidence_retention',args),false);
 await db.query("delete from storage.objects where bucket_id='verification-evidence' and name=$1",[req+'/cnic_front.jpg']);
 assert.equal(await rpc('finish_evidence_retention',['b'.repeat(64),work.lease,'student',req]),false);
 assert.equal(await rpc('finish_evidence_retention',[key,id(999),'student',req]),false);
 assert.equal(await rpc('finish_evidence_retention',args),true);assert.equal(await rpc('finish_evidence_retention',args),false);
 assert.equal((await db.query("select count(*) n from public.audit_logs where action='verification.evidence_purged'")).rows[0].n,1);
 assert.equal((await db.query('select count(*) n from sathchalo_private.verification_documents')).rows[0].n,1);
}));
test('hold changes cannot race an in-flight deletion; release permits holds and later retry without bypassing them',()=>fixture(async()=>{
 const work=await claim();await assert.rejects(guard(()=>db.exec('update sathchalo_private.student_review_decisions set retention_hold=true')),{code:'55000'});
 assert.equal(await rpc('release_evidence_retention',[key,work.lease]),true);await db.exec('update sathchalo_private.student_review_decisions set retention_hold=true');
 assert.equal(await rpc('finish_evidence_retention',[key,work.lease,'student',req]),false);
}));
test('expired proof/lease, disabled state and all ordinary API roles fail closed',()=>fixture(async()=>{
 for(const role of ['anon','authenticated'])await assert.rejects(claim(key,role),{code:'42501'});
 for(const table of ['retention_control','retention_jobs','retention_due'])for(const role of ['anon','authenticated','service_role'])await assert.rejects(guard(async()=>{await db.exec('set local role '+role);await db.exec('select * from sathchalo_private.'+table);}),{code:'42501'});
 await assert.rejects(claim('b'.repeat(64)),{code:'42501'});
 await db.exec('savepoint expiry');await db.exec("update sathchalo_private.retention_control set proof_until=now()-interval '1 second'");await assert.rejects(claim(),{code:'42501'});await db.exec('rollback to savepoint expiry;release savepoint expiry');
 const work=await claim();await db.exec("update sathchalo_private.retention_control set lease_until=now()-interval '1 second'");assert.equal(await rpc('finish_evidence_retention',[key,work.lease,'student',req]),false);
 await db.exec('update sathchalo_private.retention_control set enabled=false');await assert.rejects(claim(),{code:'42501'});
}));
test('each removal rechecks the pause switch, due job and cleanup headroom immediately before Storage work',()=>fixture(async()=>{
 const work=await claim(),args=[key,work.lease,'student',req];assert.equal(await rpc('prepare_evidence_retention',args),true);
 await db.exec('update sathchalo_private.retention_control set enabled=false');assert.equal(await rpc('prepare_evidence_retention',args),false);
 await db.exec("update sathchalo_private.retention_control set enabled=true,lease_until=clock_timestamp()+interval '5 seconds'");assert.equal(await rpc('prepare_evidence_retention',args),false);
}));
