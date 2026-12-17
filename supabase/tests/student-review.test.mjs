import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { before, after, test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';

const db = new PGlite();
const id = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const [alice,bob,reviewer,southReviewer,coordinator,systemAdmin,expired,inactive] = [1,2,3,4,5,6,7,8].map(id);
const [north,south,northCampus,southCampus,request,otherRequest,operation] = [11,12,21,22,31,32,41].map(id);
const checks = { identity_matches:true, enrollment_confirmed:true, email_checked:true, address_confirmed:true, student_card_current:true, evidence_readable:true };
const validUntil = new Date(Date.now() + 90 * 86400000).toISOString();
const reviewSql = 'select public.review_student_verification($1,$2,$3,$4::boolean,$5,$6,$7::jsonb,$8::boolean,$9::timestamptz) as id';
const args = (extra = {}) => {
  const values = { operation, request, reviewer, mfa:true, decision:'verified', reason:null, checks, back:false, validUntil, ...extra };
  return [values.operation,values.request,values.reviewer,values.mfa,values.decision,values.reason,JSON.stringify(values.checks),values.back,values.validUntil];
};
async function asRole(role, run) {
  assert.ok(['anon','authenticated','service_role'].includes(role));
  await db.exec('savepoint api_operation');
  try {
    await db.exec(`set local role ${role}`);
    const result = await run();
    await db.exec('reset role; release savepoint api_operation');
    return result;
  } catch (error) { await db.exec('rollback to savepoint api_operation; release savepoint api_operation'); throw error; }
}
const review = (extra = {}, role = 'service_role') => asRole(role, () => db.query(reviewSql,args(extra)));
before(async () => {
  for (const file of ['./auth-fixture.sql','./storage-fixture.sql',
    '../migrations/20261201000100_university_profile_foundation.sql',
    '../migrations/20261201000200_private_student_verification.sql',
    '../migrations/20261201000300_verification_upload_admission.sql',
    '../migrations/20261202000100_scoped_student_review.sql']) await db.exec(await readFile(new URL(file,import.meta.url),'utf8'));
});
after(() => db.close());
async function fixture(run) {
  await db.exec('begin');
  try {
    for (const [i,user] of [alice,bob,reviewer,southReviewer,coordinator,systemAdmin,expired,inactive].entries()) await db.query('insert into auth.users values($1,$2)',[user,`synthetic-${i}@example.test`]);
    await db.query("insert into public.universities(id,slug,name,is_active) values($1,'north','Demo North',true),($2,'south','Demo South',true)",[north,south]);
    await db.query("insert into public.campuses(id,university_id,slug,name,city,is_active) values($1,$2,'main','North Main','Lahore',true),($3,$4,'main','South Main','Karachi',true)",[northCampus,north,southCampus,south]);
    await db.query("insert into public.profiles(id,university_id,campus_id,full_name,student_no,verification_status) values($1,$3,$4,'Alice Demo','ROLL-1','pending'),($2,$5,$6,'Bob Demo','ROLL-2','pending')",[alice,bob,north,northCampus,south,southCampus]);
    await db.query('insert into public.verification_requests(id,user_id,university_id,campus_id) values($1,$2,$3,$4),($5,$6,$7,$8)',[request,alice,north,northCampus,otherRequest,bob,south,southCampus]);
    for (const [index,user] of [alice,bob].entries()) await db.query('insert into sathchalo_private.private_identities(user_id,sealed_identity,cnic_digest,key_version) values($1,$2,$3,1)',[user,new Uint8Array(96).fill(10),new Uint8Array(32).fill(index+1)]);
    for (const req of [request,otherRequest]) for (const kind of ['cnic_front','cnic_back','student_card_front','address_proof']) await db.query('insert into sathchalo_private.verification_documents(request_id,kind,private_path,mime_type,file_size) values($1,$2,$3,$4,$5)',[req,kind,`${req}/${kind}.jpg`,'image/jpeg',10000]);
    for (const [user,role,university,campus,isActive,expiry] of [
      [reviewer,'university_admin',north,northCampus,true,null], [southReviewer,'university_admin',south,southCampus,true,null],
      [coordinator,'coordinator',north,northCampus,true,null], [systemAdmin,'system_admin',null,null,true,null],
      [expired,'university_admin',north,northCampus,true,new Date(Date.now()-60000).toISOString()], [inactive,'university_admin',north,northCampus,false,null],
    ]) await db.query('insert into public.staff_assignments(user_id,role,university_id,campus_id,is_active,expires_at) values($1,$2,$3,$4,$5,$6)',[user,role,university,campus,isActive,expiry]);
    await run();
  } finally { await db.exec('rollback'); }
}

test('only the trusted endpoint may review, and MFA confirmation is mandatory', () => fixture(async () => {
  for (const role of ['anon','authenticated']) await assert.rejects(review({},role),{code:'42501'});
  for (const mfa of [false,null]) await assert.rejects(review({mfa}),{code:'42501'});
  assert.equal((await db.query('select count(*)::int as n from sathchalo_private.student_review_decisions')).rows[0].n,0);
}));
test('wrong campus, coordinator, global admin, expired/inactive assignment and self-review are denied', () => fixture(async () => {
  for (const user of [southReviewer,coordinator,systemAdmin,expired,inactive]) await assert.rejects(review({reviewer:user}),{code:'42501'});
  await db.query("insert into public.staff_assignments(user_id,role,university_id,campus_id) values($1,'university_admin',$2,$3)",[alice,north,northCampus]);
  await assert.rejects(review({reviewer:alice}),{code:'42501'});
  await assert.rejects(review({request:otherRequest}),{code:'42501'});
}));
test('approval atomically records reviewer, expiry, request state, audit and retention deadline', () => fixture(async () => {
  assert.deepEqual((await review()).rows,[{id:operation}]);
  const profile=(await db.query('select verification_status,verified_by,verification_valid_until,review_reason from public.profiles where id=$1',[alice])).rows[0];
  assert.equal(profile.verification_status,'verified'); assert.equal(profile.verified_by,reviewer); assert.equal(new Date(profile.verification_valid_until).toISOString(),validUntil); assert.equal(profile.review_reason,null);
  assert.equal((await db.query('select status from public.verification_requests where id=$1',[request])).rows[0].status,'verified');
  const decision=(await db.query('select reviewed_at,evidence_delete_after,retention_hold from sathchalo_private.student_review_decisions')).rows[0];
  const days=(new Date(decision.evidence_delete_after)-new Date(decision.reviewed_at))/86400000;
  assert.ok(days>=30 && days<30.001); assert.equal(decision.retention_hold,false);
  assert.deepEqual((await db.query('select actor_id,action,reason from public.audit_logs')).rows,[{actor_id:reviewer,action:'student_verification.verified',reason:'enrollment_and_evidence_checked'}]);
}));
test('rejection requires an approved reason code and reveals an actionable non-sensitive message', () => fixture(async () => {
  for (const reason of [null,'unrecognized','CNIC 00000-0000000-0']) await assert.rejects(review({decision:'rejected',reason,validUntil:null,checks:{}}),{code:'22023'});
  await review({decision:'rejected',reason:'unreadable_evidence',validUntil:null,checks:{},back:null});
  const profile=(await db.query('select verification_status,verified_by,verified_at,verification_valid_until,review_reason from public.profiles where id=$1',[alice])).rows[0];
  assert.equal(profile.verification_status,'rejected'); assert.equal(profile.verified_by,null); assert.equal(profile.verified_at,null); assert.equal(profile.verification_valid_until,null);
  assert.match(profile.review_reason,/clearer photos/);
  assert.deepEqual((await db.query('select action,reason from public.audit_logs')).rows,[{action:'student_verification.rejected',reason:'unreadable_evidence'}]);
}));
test('retries are idempotent, altered operation IDs/payloads cannot replace an existing decision', () => fixture(async () => {
  await review(); await review();
  await assert.rejects(review({operation:id(42)}),{code:'22023'});
  await assert.rejects(review({decision:'rejected',reason:'identity_mismatch',validUntil:null,checks:{}}),{code:'22023'});
  assert.equal((await db.query('select count(*)::int as n from public.audit_logs')).rows[0].n,1);
  await db.query('update public.staff_assignments set is_active=false where user_id=$1',[reviewer]);
  await assert.rejects(review(),{code:'42501'});
}));
test('approval rejects missing/false confirmations, extra fields, expired validity and missing card reverse', () => fixture(async () => {
  for (const extra of [{checks:{}},{checks:{...checks,email_checked:false}},{checks:{...checks,identity_matches:'true'}},
    {checks:{...checks,private_cnic:'0000000000000'}},{validUntil:new Date(Date.now()-60000).toISOString()},{validUntil:null},{back:null},{back:true}]) {
    await assert.rejects(review(extra),{code:'22023'});
  }
  assert.equal((await db.query('select verification_status from public.profiles where id=$1',[alice])).rows[0].verification_status,'pending');
}));
test('each required evidence kind and private identity must exist independently', () => fixture(async () => {
  for (const kind of ['cnic_front','cnic_back','student_card_front','address_proof']) {
    await db.exec('savepoint missing_evidence');
    await db.query('delete from sathchalo_private.verification_documents where request_id=$1 and kind=$2',[request,kind]);
    await assert.rejects(review(),{code:'22023'});
    await db.exec('rollback to savepoint missing_evidence; release savepoint missing_evidence');
  }
  await db.query('delete from sathchalo_private.private_identities where user_id=$1',[alice]);
  await assert.rejects(review(),{code:'22023'});
}));
test('inactive directory, campus mismatch and suspended profile fail closed', () => fixture(async () => {
  await db.exec('savepoint state_change');
  await db.query('update public.universities set is_active=false where id=$1',[north]); await assert.rejects(review(),{code:'42501'});
  await db.exec('rollback to savepoint state_change');
  await db.query('update public.profiles set university_id=$1,campus_id=$2 where id=$3',[south,southCampus,alice]); await assert.rejects(review(),{code:'42501'});
  await db.exec('rollback to savepoint state_change');
  await db.query("update public.profiles set verification_status='suspended' where id=$1",[alice]); await assert.rejects(review(),{code:'22023'});
}));
test('verified roll-number conflict rolls back profile, request, decision and audit together', () => fixture(async () => {
  await db.query("update public.profiles set university_id=$1,campus_id=$2,student_no='ROLL-1',verification_status='verified',verified_by=$3,verified_at=now(),verification_valid_until=$4 where id=$5",[north,northCampus,reviewer,validUntil,bob]);
  await assert.rejects(review(),{code:'23505'});
  assert.equal((await db.query('select verification_status from public.profiles where id=$1',[alice])).rows[0].verification_status,'pending');
  assert.equal((await db.query('select status from public.verification_requests where id=$1',[request])).rows[0].status,'pending');
  assert.equal((await db.query('select count(*)::int as n from sathchalo_private.student_review_decisions')).rows[0].n,0);
  assert.equal((await db.query('select count(*)::int as n from public.audit_logs')).rows[0].n,0);
}));
test('private review decisions cannot be read or edited directly by API roles', () => fixture(async () => {
  await review();
  for (const role of ['anon','authenticated','service_role']) await assert.rejects(asRole(role,()=>db.query('select * from sathchalo_private.student_review_decisions')),{code:'42501'});
  assert.equal((await db.query("select rowsecurity from pg_tables where schemaname='sathchalo_private' and tablename='student_review_decisions'")).rows[0].rowsecurity,true);
}));
