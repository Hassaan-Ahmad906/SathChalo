import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { before, after, test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';
const db = new PGlite();
const id = (n) => `00000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
const [alice,bob,carol,reviewer,north,south,northCampus,southCampus,car,otherCar]=[1,2,3,4,11,12,21,22,31,32].map(id);
before(async()=>{
  for(const file of ['./auth-fixture.sql','./storage-fixture.sql',
    '../migrations/20261201000100_university_profile_foundation.sql','../migrations/20261201000200_private_student_verification.sql',
    '../migrations/20261201000300_verification_upload_admission.sql','../migrations/20261202000100_scoped_student_review.sql',
    '../migrations/20261204000100_staff_review_access.sql','../migrations/20261204000200_driver_vehicle_foundation.sql'])
    await db.exec(await readFile(new URL(file,import.meta.url),'utf8'));
});
after(()=>db.close());
async function guard(run){await db.exec('savepoint operation');try{const result=await run();await db.exec('release savepoint operation');return result;}catch(error){await db.exec('rollback to savepoint operation;release savepoint operation');throw error;}}
async function api(role,user,run){return guard(async()=>{assert.ok(['anon','authenticated','service_role'].includes(role));await db.exec(`set local role ${role}`);await db.query("select set_config('request.jwt.claim.sub',$1,true)",[user??'']);try{return await run();}finally{await db.exec('reset role').catch(()=>{});}});}
const saveDriver=(user=alice,licence='Motorcar',expiry='2099-06-30')=>api('authenticated',user,()=>db.query('select public.save_driver_draft($1,$2::date) as id',[licence,expiry]));
const saveVehicle=(user=alice,vehicle=car,type='car',model='Demo Model',color='White',seats=3)=>api('authenticated',user,()=>db.query('select public.save_vehicle_draft($1,$2,$3,$4,$5) as id',[vehicle,type,model,color,seats]));
const eligible=(user=alice,vehicle=car)=>api('authenticated',user,()=>db.query('select public.get_my_driver_eligibility($1) as eligible',[vehicle]));
const isEligible=async(user=alice,vehicle=car)=>(await eligible(user,vehicle)).rows[0].eligible;
async function fixture(run){await db.exec('begin');try{
  for(const [index,user] of [alice,bob,carol,reviewer].entries())await db.query('insert into auth.users values($1,$2)',[user,`driver-${index}@example.test`]);
  await db.query("insert into public.universities(id,slug,name,is_active) values($1,'north','Demo North',true),($2,'south','Demo South',true)",[north,south]);
  await db.query("insert into public.campuses(id,university_id,slug,name,city,is_active) values($1,$2,'main','North Main','Lahore',true),($3,$4,'main','South Main','Karachi',true)",[northCampus,north,southCampus,south]);
  for(const [user,uni,campus,status]of [[alice,north,northCampus,'verified'],[bob,south,southCampus,'verified'],[carol,north,northCampus,'pending']])
    await db.query("insert into public.profiles(id,university_id,campus_id,full_name,student_no,verification_status,verified_by,verified_at,verification_valid_until) values($1::uuid,$2,$3,'Demo Student',($1::uuid)::text,$4::public.student_verification_status,$5,now(),now()+interval '90 days')",[user,uni,campus,status,reviewer]);
  for(const [user,uni,campus,vehicle]of [[alice,north,northCampus,car],[bob,south,southCampus,otherCar]]){
    await db.query("insert into public.driver_credentials(user_id,university_id,campus_id,licence_class,expires_on) values($1,$2,$3,'Motorcar','2099-06-30')",[user,uni,campus]);
    await db.query("insert into public.vehicles(id,driver_id,university_id,campus_id,vehicle_type,model,color,passenger_capacity) values($1,$2,$3,$4,'car','Demo Model','White',3)",[vehicle,user,uni,campus]);
  }
  await run();
}finally{await db.exec('rollback');}}
async function approve(){await db.query("update public.driver_credentials set status='verified',approved_vehicle_types=array['car'],verified_by=$1,verified_at=now()",[reviewer]);await db.query("update public.vehicles set status='verified',verified_by=$1,verified_at=now()",[reviewer]);}

test('driver/vehicle tables isolate owner reads and deny every direct client or service mutation',()=>fixture(async()=>{
  for(const table of ['driver_credentials','vehicles']){
    await assert.rejects(api('anon',null,()=>db.query(`select * from public.${table}`)),{code:'42501'});
    const rows=await api('authenticated',alice,()=>db.query(`select * from public.${table}`));
    assert.equal(rows.rows.length,1);assert.equal(rows.rows[0][table==='vehicles'?'driver_id':'user_id'],alice);
    for(const role of ['authenticated','service_role'])for(const sql of [`update public.${table} set status='verified'`,`delete from public.${table}`,`insert into public.${table} default values`])
      await assert.rejects(api(role,alice,()=>db.exec(sql)),{code:'42501'});
  }
}));
test('draft RPCs derive the owner and campus, normalize metadata and record fixed audit reasons',()=>fixture(async()=>{
  assert.equal((await saveDriver(alice,' Motorcar A ','2099-01-01')).rows[0].id,alice);
  const saved=await saveVehicle(alice,null,'car',' Demo New ',' Silver ',2);assert.ok(saved.rows[0].id);
  const vehicle=(await db.query('select * from public.vehicles where id=$1',[saved.rows[0].id])).rows[0];
  assert.equal(vehicle.driver_id,alice);assert.equal(vehicle.university_id,north);assert.equal(vehicle.campus_id,northCampus);assert.equal(vehicle.model,'Demo New');assert.equal(vehicle.status,'draft');
  const audit=(await db.query('select action,reason from public.audit_logs order by created_at')).rows;
  assert.deepEqual(audit,[{action:'driver_draft.saved',reason:'details_require_manual_review'},{action:'vehicle_draft.saved',reason:'details_require_manual_review'}]);
  assert.equal((await db.query('select licence_class from public.driver_credentials where user_id=$1',[bob])).rows[0].licence_class,'Motorcar');
}));
test('unverified/expired/suspended students and inactive catalog cannot write driver or vehicle drafts',()=>fixture(async()=>{
  await assert.rejects(saveDriver(carol),{code:'42501'});
  for(const status of ['pending','rejected','suspended','deactivated']){
    await db.query('update public.profiles set verification_status=$1 where id=$2',[status,alice]);
    await assert.rejects(saveDriver(),{code:'42501'});await assert.rejects(saveVehicle(),{code:'42501'});
  }
  await db.query("update public.profiles set verification_status='verified',verification_valid_until=verified_at+interval '1 millisecond' where id=$1",[alice]);
  await assert.rejects(saveDriver(),{code:'42501'});
  await db.query("update public.profiles set verification_valid_until=now()+interval '90 days' where id=$1",[alice]);
  await db.query('update public.campuses set is_active=false where id=$1',[northCampus]);
  await assert.rejects(saveDriver(),{code:'42501'});await assert.rejects(saveVehicle(),{code:'42501'});
}));
test('invalid licence metadata, foreign vehicles, capacities and missing driver drafts fail without changing state',()=>fixture(async()=>{
  for(const [licence,expiry]of [[null,'2099-01-01'],['X','2099-01-01'],['12345','2099-01-01'],['Motor\ncar','2099-01-01'],['Motorcar',null],['Motorcar','2000-01-01']])await assert.rejects(saveDriver(alice,licence,expiry),{code:'22023'});
  for(const [type,seats]of [['car',0],['car',9],['motorcycle',2],['unknown',1],[null,1],['car',null]])await assert.rejects(saveVehicle(alice,car,type,'Demo','White',seats),{code:'22023'});
  await assert.rejects(saveVehicle(alice,otherCar),{code:'42501'});await assert.rejects(saveVehicle(alice,id(999)),{code:'42501'});
  await db.query('delete from public.vehicles where driver_id=$1',[alice]);await db.query('delete from public.driver_credentials where user_id=$1',[alice]);
  await assert.rejects(saveVehicle(alice,null),{code:'42501'});
}));
test('pending, suspended and revoked records cannot be edited to bypass review',()=>fixture(async()=>{
  for(const status of ['pending','suspended','revoked']){
    await db.query('update public.driver_credentials set status=$1 where user_id=$2',[status,alice]);
    await assert.rejects(saveDriver(alice,'Changed Class'),{code:'42501'});
  }
  await db.query("update public.driver_credentials set status='draft' where user_id=$1",[alice]);
  for(const status of ['pending','suspended','revoked']){
    await db.query('update public.vehicles set status=$1 where id=$2',[status,car]);
    await assert.rejects(saveVehicle(alice,car,'car','Changed Model'),{code:'42501'});
  }
}));
test('driving requires separate driver and vehicle approvals, matching class, ownership and current student verification',()=>fixture(async()=>{
  assert.equal(await isEligible(),false);
  await db.query("update public.driver_credentials set status='verified',approved_vehicle_types=array['car'],verified_by=$1,verified_at=now() where user_id=$2",[reviewer,alice]);
  assert.equal(await isEligible(),false);await approve();assert.equal(await isEligible(),true);
  assert.equal(await isEligible(alice,otherCar),false);assert.equal(await isEligible(alice,id(999)),false);
  await db.query("update public.driver_credentials set approved_vehicle_types=array['motorcycle'] where user_id=$1",[alice]);assert.equal(await isEligible(),false);
  await assert.rejects(api('anon',null,()=>db.query('select public.get_my_driver_eligibility($1)',[car])),{code:'42501'});
}));
test('expiry and revocation deny eligibility immediately without waiting for a background job',()=>fixture(async()=>{
  await approve();assert.equal(await isEligible(),true);
  await db.query("update public.driver_credentials set expires_on=(clock_timestamp() at time zone 'Asia/Karachi')::date where user_id=$1",[alice]);assert.equal(await isEligible(),true);
  await db.query("update public.driver_credentials set expires_on=(clock_timestamp() at time zone 'Asia/Karachi')::date-1 where user_id=$1",[alice]);assert.equal(await isEligible(),false);
  await db.query("update public.driver_credentials set expires_on='2000-01-01' where user_id=$1",[alice]);assert.equal(await isEligible(),false);
  await db.query("update public.driver_credentials set expires_on='2099-06-30' where user_id=$1",[alice]);
  for(const status of ['suspended','revoked','pending','rejected']){await db.query('update public.driver_credentials set status=$1 where user_id=$2',[status,alice]);assert.equal(await isEligible(),false);}
  await approve();await db.query("update public.profiles set verification_status='suspended' where id=$1",[alice]);assert.equal(await isEligible(),false);
  await db.query("update public.profiles set verification_status='verified',verification_valid_until=verified_at+interval '1 millisecond' where id=$1",[alice]);assert.equal(await isEligible(),false);
}));
test('inactive university/campus and changed tenant snapshots invalidate approvals',()=>fixture(async()=>{
  await approve();
  await db.query('update public.universities set is_active=false where id=$1',[north]);assert.equal(await isEligible(),false);
  await db.query('update public.universities set is_active=true where id=$1',[north]);
  await db.query('update public.campuses set is_active=false where id=$1',[northCampus]);assert.equal(await isEligible(),false);
  await db.query('update public.campuses set is_active=true where id=$1',[northCampus]);
  await db.query('update public.profiles set university_id=$1,campus_id=$2 where id=$3',[south,southCampus,alice]);assert.equal(await isEligible(),false);
}));
test('material licence edits reset driver approval while unchanged saves retain it',()=>fixture(async()=>{
  await approve();await saveDriver();assert.equal(await isEligible(),true);
  assert.equal((await db.query('select count(*)::int as n from public.audit_logs')).rows[0].n,0);
  await saveDriver(alice,'Changed Class');assert.equal(await isEligible(),false);
  const driver=(await db.query('select status,verified_by,approved_vehicle_types from public.driver_credentials where user_id=$1',[alice])).rows[0];
  assert.deepEqual(driver,{status:'draft',verified_by:null,approved_vehicle_types:[]});
}));
test('material vehicle edits reset only that vehicle and cannot retain trusted capacity approval',()=>fixture(async()=>{
  const another=(await saveVehicle(alice,null)).rows[0].id;
  await approve();await saveVehicle();assert.equal(await isEligible(),true);
  await saveVehicle(alice,car,'car','Changed Model','White',4);assert.equal(await isEligible(),false);
  assert.equal((await db.query('select status from public.driver_credentials where user_id=$1',[alice])).rows[0].status,'verified');
  assert.deepEqual((await db.query('select status,verified_by,passenger_capacity from public.vehicles where id=$1',[car])).rows,[{status:'draft',verified_by:null,passenger_capacity:4}]);
  assert.equal(await isEligible(alice,another),true);
}));
test('trusted metadata constraints still prohibit self-approval and incompatible motorcycle capacity',()=>fixture(async()=>{
  await assert.rejects(guard(()=>db.query("update public.driver_credentials set status='verified',approved_vehicle_types=array['car'],verified_by=user_id,verified_at=now() where user_id=$1",[alice])),{code:'23514'});
  await assert.rejects(guard(()=>db.query("update public.vehicles set status='verified',verified_by=driver_id,verified_at=now() where id=$1",[car])),{code:'23514'});
  await assert.rejects(guard(()=>db.query("update public.vehicles set vehicle_type='motorcycle',passenger_capacity=2 where id=$1",[car])),{code:'23514'});
}));
test('pilot vehicle creation is bounded and private eligibility helper cannot be called by API roles',()=>fixture(async()=>{
  await saveVehicle(alice,null);await saveVehicle(alice,null);
  await assert.rejects(saveVehicle(alice,null),{code:'22023'});
  await saveVehicle(alice,car,'car','Existing Edit');
  for(const role of ['anon','authenticated','service_role'])await assert.rejects(api(role,alice,()=>db.query('select sathchalo_private.driver_is_eligible($1,$2)',[alice,car])),{code:'42501'});
  const rls=await db.query("select bool_and(relrowsecurity) as enabled from pg_class where oid in ('public.driver_credentials'::regclass,'public.vehicles'::regclass)");assert.equal(rls.rows[0].enabled,true);
}));
