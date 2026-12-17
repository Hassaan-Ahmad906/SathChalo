import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {before,after,test} from 'node:test';
import {PGlite} from '@electric-sql/pglite';
const db=new PGlite(),id=n=>`00000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
const [student,other,reviewer,foreign,coordinator,global,noProfile]=[1,2,3,4,5,6,7].map(id);
const [university,campus,campus2,assignment,foreignAssignment]=[11,21,22,31,32].map(id);
before(async()=>{for(const file of ['./auth-fixture.sql','../migrations/20261201000100_university_profile_foundation.sql','../migrations/20261215000200_reviewer_support_contacts.sql'])await db.exec(await readFile(new URL(file,import.meta.url),'utf8'));});
after(()=>db.close());
async function fixture(run){await db.exec('begin');try{
  for(const user of [student,other,reviewer,foreign,coordinator,global,noProfile])await db.query('insert into auth.users values($1,$2)',[user,`${user}@example.test`]);
  await db.query("insert into public.universities(id,slug,name,is_active) values($1,'test','Synthetic University',true)",[university]);
  await db.query("insert into public.campuses(id,university_id,slug,name,city,is_active) values($1,$3,'north','North Campus','Lahore',true),($2,$3,'south','South Campus','Karachi',true)",[campus,campus2,university]);
  await db.query("insert into public.profiles(id,university_id,campus_id,full_name,student_no) values($1,$3,$4,'Synthetic Student','S-1'),($2,$3,$5,'Synthetic Other','S-2')",[student,other,university,campus,campus2]);
  for(const [a,user,role,site,uni] of [[assignment,reviewer,'university_admin',campus,university],[foreignAssignment,foreign,'university_admin',campus2,university],[id(33),coordinator,'coordinator',campus,university],[id(34),global,'system_admin',null,null]])
    await db.query('insert into public.staff_assignments(id,user_id,role,campus_id,university_id) values($1,$2,$3,$4,$5)',[a,user,role,site,uni]);
  await run();
}finally{await db.exec('rollback');}}
async function as(role,who,run){await db.exec('savepoint action');try{
  assert.ok(['authenticated','anon','service_role'].includes(role));await db.exec(`set local role ${role}`);
  await db.query("select set_config('request.jwt.claim.sub',$1,true)",[who??'']);
  const r=await run();await db.exec('reset role;release savepoint action');return r;
}catch(e){await db.exec('rollback to savepoint action;release savepoint action');throw e;}}
const read=(who=student,role='authenticated')=>as(role,who,()=>db.query('select public.get_my_verification_support() result')).then(r=>r.rows[0].result);
const mine=(who=reviewer,mfa=true,role='service_role')=>as(role,who,()=>db.query('select public.get_reviewer_support_contacts($1,$2) result',[who,mfa])).then(r=>r.rows[0].result);
const save=(options={})=>{const o={who:reviewer,mfa:true,role:'service_role',assignment,name:'Synthetic verification office',email:'reviewer@example.test',phone:'+92 42 1234567',location:'Student affairs office',hours:'Mon–Fri, 9 am–4 pm',published:true,...options};return as(o.role,o.who,()=>db.query('select public.set_reviewer_support_contact($1,$2,$3,$4,$5,$6,$7,$8,$9) result',[o.who,o.mfa,o.assignment,o.name,o.email,o.phone,o.location,o.hours,o.published]));};

test('empty support never invents contact details or exposes staff Auth identities',()=>fixture(async()=>{
  assert.deepEqual(await read(),{campusName:'North Campus',universityName:'Synthetic University',contacts:[]});
  assert.deepEqual(await read(noProfile),{campusName:null,universityName:null,contacts:[]});
  assert.equal((await mine())[0].email,'');
}));
test('students see only published contacts belonging to their current campus',()=>fixture(async()=>{
  await save();const r=await read();assert.equal(r.contacts.length,1);assert.equal(r.contacts[0].email,'reviewer@example.test');
  assert.deepEqual(Object.keys(r.contacts[0]).sort(),['email','hours','location','name','phone']);
  assert.equal(JSON.stringify(r).includes(reviewer),false);assert.equal((await read(other)).contacts.length,0);
  await save({who:foreign,assignment:foreignAssignment,name:'Other office'});assert.equal((await read()).contacts[0].name,'Synthetic verification office');
  assert.equal((await read(other)).contacts[0].name,'Other office');
}));
test('student and anonymous clients cannot list staff contacts, write contacts or read the private table',()=>fixture(async()=>{
  for(const role of ['anon','authenticated']){
    await assert.rejects(save({role}),{code:'42501'});await assert.rejects(mine(reviewer,true,role),{code:'42501'});
    await assert.rejects(as(role,student,()=>db.query('select * from sathchalo_private.reviewer_support_contacts')),{code:'42501'});
  }
  await assert.rejects(read(null,'anon'),{code:'42501'});await assert.rejects(read(null),{code:'42501'});
}));
test('publication requires current own reviewer assignment and trusted MFA',()=>fixture(async()=>{
  for(const options of [{mfa:false},{who:student},{who:foreign},{who:coordinator},{who:global}])await assert.rejects(save(options),{code:'42501'});
  await assert.rejects(mine(coordinator),{code:'42501'});await assert.rejects(mine(global),{code:'42501'});
  await db.query("update public.staff_assignments set expires_at=now()-interval '1 second' where id=$1",[assignment]);
  await assert.rejects(save(),{code:'42501'});
}));
test('unpublishing, assignment revocation and campus closure immediately remove student contact access',()=>fixture(async()=>{
  await save();await save({published:false});assert.equal((await read()).contacts.length,0);
  await save();await db.query('update public.staff_assignments set is_active=false where id=$1',[assignment]);assert.equal((await read()).contacts.length,0);
  await db.query('update public.staff_assignments set is_active=true,expires_at=now()-interval \'1 second\' where id=$1',[assignment]);assert.equal((await read()).contacts.length,0);
  await db.query('update public.staff_assignments set expires_at=null where id=$1',[assignment]);
  await db.query('update public.campuses set is_active=false where id=$1',[campus]);assert.equal((await read()).contacts.length,0);await assert.rejects(save(),{code:'42501'});
}));
test('exact retries are idempotent and audit contains no contact payload',()=>fixture(async()=>{
  await save();await save();let r=await db.query("select action,reason from public.audit_logs where action like 'support.%'");
  assert.deepEqual(r.rows,[{action:'support.contact_published',reason:null}]);
  await save({published:false});r=await db.query("select count(*)::int n from public.audit_logs where action like 'support.%'");assert.equal(r.rows[0].n,2);
}));
test('invalid contacts and control characters are rejected without a write',()=>fixture(async()=>{
  for(const o of [{name:'x'},{email:'bad email'},{email:'a@x..test'},{email:'.a@example.test'},{email:'a@example.test\r\nbcc:evil@test.test'},{phone:'-------'},{phone:'1234567890123456'},{phone:'javascript:alert(1)'},{email:'',phone:''},{location:'x'.repeat(181)},{hours:'line\nline'}])await assert.rejects(save(o),{code:'22023'});
  assert.equal((await read()).contacts.length,0);
}));
