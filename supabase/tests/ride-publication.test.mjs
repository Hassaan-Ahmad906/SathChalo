import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { before, after, test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';
const db=new PGlite();
const id=n=>`00000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
const [driver,passenger,otherCampus,otherUniversity,pending,reviewer,uni,uni2,campus,campus2,campus3,car]=[1,2,3,4,5,6,11,12,21,22,23,31].map(id);
const depart='2090-01-02T06:00:00.000Z',from='2090-01-02T00:00:00Z',until='2090-01-03T00:00:00Z';
before(async()=>{
  for(const file of ['./auth-fixture.sql','./storage-fixture.sql',
    '../migrations/20261201000100_university_profile_foundation.sql','../migrations/20261201000200_private_student_verification.sql',
    '../migrations/20261201000300_verification_upload_admission.sql','../migrations/20261202000100_scoped_student_review.sql',
    '../migrations/20261204000100_staff_review_access.sql','../migrations/20261204000200_driver_vehicle_foundation.sql',
    '../migrations/20261204000300_private_driver_submission.sql','../migrations/20261204000400_scoped_driver_review.sql',
    '../migrations/20261204000500_staff_driver_access.sql','../migrations/20261205000100_ride_publication_discovery.sql'])
    await db.exec(await readFile(new URL(file,import.meta.url),'utf8'));
});
after(()=>db.close());
async function guard(run){await db.exec('savepoint operation');try{const value=await run();await db.exec('release savepoint operation');return value;}catch(error){await db.exec('rollback to savepoint operation;release savepoint operation');throw error;}}
async function api(role,user,run){return guard(async()=>{
  assert.ok(['anon','authenticated','service_role'].includes(role));await db.exec(`set local role ${role}`);
  await db.query("select set_config('request.jwt.claim.sub',$1,true)",[user??'']);
  try{return await run();}finally{await db.exec('reset role').catch(()=>{});}
});}
async function fixture(run){await db.exec('begin');try{
  for(const [i,user]of [driver,passenger,otherCampus,otherUniversity,pending,reviewer].entries())await db.query('insert into auth.users values($1,$2)',[user,`rider-${i}@example.test`]);
  await db.query("insert into public.universities(id,slug,name,is_active) values($1,'north','Demo North',true),($2,'south','Demo South',true)",[uni,uni2]);
  for(const [c,u,slug]of [[campus,uni,'main'],[campus2,uni,'other'],[campus3,uni2,'south']])
    await db.query("insert into public.campuses(id,university_id,slug,name,city,is_active) values($1,$2,$3,'Demo Campus','Lahore',true)",[c,u,slug]);
  for(const [user,u,c,status]of [[driver,uni,campus,'verified'],[passenger,uni,campus,'verified'],[otherCampus,uni,campus2,'verified'],[otherUniversity,uni2,campus3,'verified'],[pending,uni,campus,'pending']])
    await db.query("insert into public.profiles(id,university_id,campus_id,full_name,student_no,verification_status,verified_by,verified_at,verification_valid_until) values($1::uuid,$2,$3,'Demo Student',($1::uuid)::text,$4::public.student_verification_status,$5,now(),'2099-01-01')",[user,u,c,status,reviewer]);
  await db.query("insert into public.driver_credentials(user_id,university_id,campus_id,licence_class,expires_on,status,approved_vehicle_types,verified_by,verified_at) values($1,$2,$3,'Motorcar','2099-01-01','verified',array['car'],$4,now())",[driver,uni,campus,reviewer]);
  await db.query("insert into public.vehicles(id,driver_id,university_id,campus_id,vehicle_type,model,color,passenger_capacity,status,verified_by,verified_at) values($1,$2,$3,$4,'car','Demo Car','White',3,'verified',$5,now())",[car,driver,uni,campus,reviewer]);
  await run();
}finally{await db.exec('rollback');}}
const defaults={operation:id(100),vehicle:car,origin:'Public library',destination:'Campus main gate',departure:depart,seats:2,contribution:'125.50',pickups:[{label:'Public library entrance'},{label:'Public park gate',latitude:31.5,longitude:74.3}]};
async function publish(user=driver,patch={},role='authenticated'){
  const p={...defaults,...patch};const result=await api(role,user,()=>db.query('select public.publish_ride($1,$2,$3,$4,$5,$6,$7,$8) as id',
    [p.operation,p.vehicle,p.origin,p.destination,p.departure,p.seats,p.contribution,JSON.stringify(p.pickups)]));return result.rows[0].id;
}
async function search(user=passenger,patch={},role='authenticated'){
  const p={from,until,destination:'',limit:30,...patch};return (await api(role,user,()=>db.query('select public.search_rides($1,$2,$3,$4) as rides',[p.from,p.until,p.destination,p.limit]))).rows[0].rides;
}

test('publication derives actor/campus, saves ordered public points and one atomic audit/receipt',()=>fixture(async()=>{
  const ride=await publish(driver,{origin:' Public library ',pickups:[{label:' Library entrance '}]});
  const row=(await db.query('select * from public.rides where id=$1',[ride])).rows[0];
  assert.equal(row.driver_id,driver);assert.equal(row.campus_id,campus);assert.equal(row.university_id,uni);
  assert.equal(row.seats_total,2);assert.equal(row.seats_remaining,2);assert.equal(row.approved_capacity_snapshot,3);
  assert.equal(row.contribution,'125.50');assert.equal(row.status,'open');assert.equal(row.origin,'Public library');
  const points=(await db.query('select * from public.pickup_points where ride_id=$1 order by sequence',[ride])).rows;
  assert.equal(points.length,1);assert.equal(points[0].label,'Library entrance');assert.equal(points[0].latitude,null);
  assert.equal((await db.query("select count(*)::int n from public.audit_logs where action='ride.published'")).rows[0].n,1);
  assert.equal((await db.query('select count(*)::int n from sathchalo_private.ride_publications')).rows[0].n,1);
}));

test('exact normalized retries across time zones return one ride; altered operation payload conflicts',()=>fixture(async()=>{
  const ride=await publish();await db.exec("set local timezone='Asia/Karachi'");
  assert.equal(await publish(driver,{departure:'2090-01-02T11:00:00+05:00',origin:' Public library '}),ride);
  for(const patch of [{seats:1},{contribution:'126'},{destination:'Other gate'},{pickups:[{label:'Other public gate'}]}])await assert.rejects(publish(driver,patch),{code:'23505'});
  assert.equal((await db.query('select count(*)::int n from public.rides')).rows[0].n,1);
  assert.equal((await db.query('select count(*)::int n from public.pickup_points')).rows[0].n,2);
}));

test('publication requires separate current student, driver, vehicle and permitted class approval',()=>fixture(async()=>{
  await assert.rejects(publish(pending),{code:'42501'});await assert.rejects(publish(passenger),{code:'42501'});
  await assert.rejects(publish(driver,{vehicle:id(999)}),{code:'42501'});
  for(const table of ['public.driver_credentials','public.vehicles']){
    await db.exec(`update ${table} set status='pending'`);await assert.rejects(publish(),{code:'42501'});await db.exec(`update ${table} set status='verified'`);
  }
  await db.exec("update public.driver_credentials set approved_vehicle_types=array['motorcycle']");await assert.rejects(publish(),{code:'42501'});
}));

test('revocation, changed scope and inactive directory deny even a previous success replay',()=>fixture(async()=>{
  await publish();
  for(const sql of ["update public.vehicles set status='revoked'","update public.driver_credentials set status='suspended'","update public.profiles set verification_status='suspended' where id='"+driver+"'",'update public.campuses set is_active=false','update public.universities set is_active=false']){
    await db.exec('savepoint revoke');await db.exec(sql);await assert.rejects(publish(),{code:'42501'});await db.exec('rollback to savepoint revoke;release savepoint revoke');
  }
  await db.query('update public.profiles set campus_id=$1 where id=$2',[campus2,driver]);await assert.rejects(publish(),{code:'42501'});
}));

test('capacity, money, departure and landmark errors leave no partial ride/receipt/audit',()=>fixture(async()=>{
  for(const patch of [{operation:null},{seats:0},{seats:4},{contribution:'-1'},{contribution:'1.001'},{contribution:'NaN'},{contribution:'Infinity'},
    {departure:'2000-01-01'},{departure:'infinity'},{departure:'2100-01-01'},{origin:'x'},{destination:'PUBLIC LIBRARY'},
    {origin:'Private\naddress'},{pickups:null},{pickups:{}},{pickups:[]},{pickups:Array.from({length:9},(_,i)=>({label:`Public gate ${i}`}))},
    {pickups:[{label:'Same'},{label:' same '}]},{pickups:[{label:'Gate',address:'private'}]},
    {pickups:[{label:'Gate',latitude:31}]},{pickups:[{label:'Gate',latitude:91,longitude:74}]},
    {pickups:[{label:'Gate',latitude:'31',longitude:74}]},{pickups:[{label:null}]},{pickups:[null]}])
    await assert.rejects(publish(driver,patch),{code:'22023'},JSON.stringify(patch));
  for(const table of ['public.rides','public.pickup_points','sathchalo_private.ride_publications','public.audit_logs'])assert.equal((await db.query(`select count(*)::int n from ${table}`)).rows[0].n,0);
}));

test('scheduled departure must be covered by current student and licence validity',()=>fixture(async()=>{
  await db.query("update public.driver_credentials set expires_on='2089-12-31'");await assert.rejects(publish(),{code:'22023'});
  await db.query("update public.driver_credentials set expires_on='2099-01-01'");
  await db.query("update public.profiles set verification_valid_until='2089-12-31' where id=$1",[driver]);await assert.rejects(publish(),{code:'22023'});
}));

test('discovery is same-campus, current-student-only and returns a privacy whitelist',()=>fixture(async()=>{
  const ride=await publish();const results=await search();assert.equal(results.length,1);assert.equal(results[0].id,ride);
  assert.deepEqual(Object.keys(results[0]).sort(),['id','origin','destination','departureAt','seatsRemaining','contribution','driverName','vehicle','pickupPoints'].sort());
  assert.deepEqual(Object.keys(results[0].vehicle).sort(),['color','model','type']);
  assert.deepEqual(Object.keys(results[0].pickupPoints[0]).sort(),['id','label','sequence']);
  assert.deepEqual(results[0].pickupPoints.map(p=>p.sequence),[1,2]);
  assert.deepEqual(await search(driver),[]);assert.deepEqual(await search(otherCampus),[]);assert.deepEqual(await search(otherUniversity),[]);
  await assert.rejects(search(pending),{code:'42501'});
  await db.query("update public.profiles set verification_status='deactivated' where id=$1",[passenger]);await assert.rejects(search(),{code:'42501'});
}));

test('discovery filters and stable departure ordering are bounded with literal destination matching',()=>fixture(async()=>{
  const late=await publish(driver,{departure:'2090-01-02T07:00:00Z'});
  const early=await publish(driver,{operation:id(101)});
  assert.deepEqual((await search()).map(r=>r.id),[early,late]);assert.deepEqual((await search(passenger,{limit:1})).map(r=>r.id),[early]);
  assert.equal((await search(passenger,{destination:' CAMPUS '})).length,2);assert.deepEqual(await search(passenger,{destination:'%'}),[]);
  assert.deepEqual(await search(passenger,{from:'2090-01-03',until:'2090-01-04'}),[]);
  for(const patch of [{limit:0},{limit:51},{limit:null},{from:null},{from:'infinity'},{until:from},{destination:'a'.repeat(121)}])await assert.rejects(search(passenger,patch),{code:'22023'});
}));

test('discovery rechecks current driver, vehicle, capacity and future validity on every call',()=>fixture(async()=>{
  await publish();assert.equal((await search()).length,1);
  for(const sql of ["update public.driver_credentials set status='revoked'","update public.vehicles set status='revoked'",'update public.vehicles set passenger_capacity=1',
    "update public.driver_credentials set expires_on='2089-12-31'","update public.profiles set verification_valid_until='2089-12-31' where id='"+driver+"'",
    "update public.profiles set verification_status='suspended' where id='"+driver+"'","update public.rides set seats_remaining=0","update public.rides set status='cancelled'","update public.rides set departure_at='2000-01-01'"]){
    await db.exec('savepoint exclude');await db.exec(sql);assert.deepEqual(await search(),[]);await db.exec('rollback to savepoint exclude;release savepoint exclude');
  }
}));

test('direct API reads/writes and helper execution are denied, including service role',()=>fixture(async()=>{
  await publish();
  for(const role of ['anon','authenticated','service_role']){
    for(const table of ['public.rides','public.pickup_points','sathchalo_private.ride_publications'])for(const sql of [`select * from ${table}`,`update ${table} set id=null`,`delete from ${table}`,`insert into ${table} default values`])
      await assert.rejects(api(role,driver,()=>db.exec(sql)),{code:'42501'});
    await assert.rejects(api(role,driver,()=>db.query('select sathchalo_private.current_student($1)',[driver])),{code:'42501'});
    await assert.rejects(api(role,driver,()=>db.query("select sathchalo_private.valid_public_waypoint('{\"label\":\"Gate\"}')")),{code:'42501'});
  }
  for(const role of ['anon','service_role']){await assert.rejects(publish(driver,{},role),{code:'42501'});await assert.rejects(search(passenger,{},role),{code:'42501'});}
  await assert.rejects(publish(null),{code:'42501'});await assert.rejects(search(null),{code:'42501'});
  assert.equal((await db.query("select bool_and(relrowsecurity) enabled from pg_class where oid in ('public.rides'::regclass,'public.pickup_points'::regclass,'sathchalo_private.ride_publications'::regclass)")).rows[0].enabled,true);
}));

test('discovery denies expired viewers/inactive institutions without leaking any ride',()=>fixture(async()=>{
  await publish();
  for(const sql of ["update public.profiles set verification_valid_until=verified_at+interval '1 millisecond' where id='"+passenger+"'",'update public.campuses set is_active=false','update public.universities set is_active=false']){
    await db.exec('savepoint restrict');await db.exec(sql);await assert.rejects(search(),{code:'42501'});await db.exec('rollback to savepoint restrict;release savepoint restrict');
  }
}));

test('database constraints reject impossible seat bounds, invalid point pairs and duplicate sequence',()=>fixture(async()=>{
  const ride=await publish();
  for(const sql of ['update public.rides set seats_remaining=-1','update public.rides set seats_remaining=seats_total+1',
    'update public.rides set seats_total=approved_capacity_snapshot+1','update public.pickup_points set latitude=91,longitude=74',
    'update public.pickup_points set latitude=31,longitude=null'])await assert.rejects(guard(()=>db.exec(sql)),{code:'23514'});
  await assert.rejects(guard(()=>db.query("insert into public.pickup_points(ride_id,label,sequence) values($1,'Other public gate',1)",[ride])),{code:'23505'});
}));
