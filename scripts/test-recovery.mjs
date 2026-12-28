// Synthetic local recovery drill. Never connects to hosted Supabase or reads .env.
import {spawn} from 'node:child_process';
import {setTimeout as delay} from 'node:timers/promises';
import assert from 'node:assert/strict';
import {schemaSQL,fixtureSQL,ids as t,id} from '../supabase/tests/booking-fixture.mjs';
import {readFileSync} from 'node:fs';
const docker=process.platform==='win32'?'docker.exe':'docker';
const image='postgres:17.12-alpine@sha256:f9cf3e1f0066f0eb0c48707d864f0ac5941e9ff454a072077d97a4d278d07d73';
let container;
function command(args,input,timeout=60000){return new Promise((resolve,reject)=>{
  const child=spawn(docker,args,{stdio:['pipe','pipe','pipe'],windowsHide:true});let out='',err='';const timer=setTimeout(()=>child.kill(),timeout);
  child.stdout.on('data',x=>{out+=x;if(out.length>8e6)child.kill();});child.stderr.on('data',x=>{err+=x;if(err.length>8e6)child.kill();});
  child.once('error',()=>{clearTimeout(timer);reject(Error('Local recovery process unavailable.'));});
  child.once('close',code=>{clearTimeout(timer);if(code===0)resolve(out.trim());else{const e=Error('Local recovery command failed; private output suppressed.');e.code=err.match(/ERROR:\s+([0-9A-Z]{5}):/)?.[1]??'LOCAL';reject(e);}});
  child.stdin.on('error',()=>{});child.stdin.end(input);
});}
function sql(database,text){assert.match(container,/^[a-f0-9]{64}$/);assert.ok(['postgres','restored'].includes(database));return command(['exec','--interactive',container,'psql','-X','--quiet','--no-align','--tuples-only','--set=ON_ERROR_STOP=1','--set=VERBOSITY=verbose','--username=postgres','--dbname='+database],text);}
const asUser=(who,text)=>`begin;set local role authenticated;select set_config('request.jwt.claim.sub','${who}',true);${text};commit;`;
async function fingerprint(database){
  const tables=JSON.parse(await sql(database,"select json_agg(table_schema||'.'||table_name order by table_schema,table_name) from information_schema.tables where table_schema in('public','sathchalo_private','auth','storage','realtime') and table_type='BASE TABLE';"));
  const result={};for(const table of tables){assert.match(table,/^[a-z_]+\.[a-z_]+$/);result[table]=await sql(database,`select coalesce(md5(jsonb_agg(to_jsonb(x) order by to_jsonb(x)::text)::text),'empty') from ${table} x;`);}return result;
}
try{
  container=await command(['run','--detach','--rm','--network','none','--read-only','--label','pk.edu.sathchalo.test=recovery','--memory','512m','--cpus','1','--pids-limit','128',
    '--tmpfs','/var/lib/postgresql/data:rw,size=268435456','--tmpfs','/var/run/postgresql:rw','--tmpfs','/tmp:rw','--env','POSTGRES_HOST_AUTH_METHOD=trust',image,'-c','shared_buffers=32MB','-c','max_connections=20']);
  assert.match(container,/^[a-f0-9]{64}$/);let ready=false;
  for(let i=0;i<40;i++){try{await command(['exec',container,'pg_isready','--host=127.0.0.1','--username=postgres'],undefined,3000);ready=true;break;}catch{await delay(200);}}assert.ok(ready);
  await sql('postgres',await schemaSQL());await sql('postgres',fixtureSQL());
  await sql('postgres',readFileSync('supabase/setup/pakistan-directory.sql','utf8') + '\n' + readFileSync('supabase/setup/pakistan-campus-supplement.sql','utf8'));
  // Synthetic confirmed email account plus an uncommitted signup reservation.
  // Provider admission stays off across recovery; existing confirmed login works.
  await sql('postgres',`alter table auth.users add column email_confirmed_at timestamptz;
    insert into auth.users(id,email,email_confirmed_at) values('${id(901)}','recovery@synthetic.edu.pk',clock_timestamp());
    insert into sathchalo_private.email_signup_admissions(user_id) values('${id(901)}');
    insert into sathchalo_private.google_signup_reservations values('${id(902)}',clock_timestamp()+interval '30 minutes');`);
  const requested=await sql('postgres',asUser(t.alice,`select public.request_booking('${id(100)}','${t.ride}','${t.pickup}')`));
  const booking=JSON.parse(requested.split('\n').find(x=>x.startsWith('{'))).bookingId;assert.match(booking,/^[a-f0-9-]{36}$/);
  await sql('postgres',asUser(t.driver,`select public.accept_booking('${id(101)}','${booking}')`));
  await sql('postgres',asUser(t.alice,`select public.send_chat_message('${booking}','${id(102)}','Synthetic recovery message.')`));
  const before=await fingerprint('postgres');
  // Roles already exist in this same isolated cluster. Dump includes schema,
  // function bodies, grants, RLS, constraints, sequences and synthetic rows.
  const dump=await command(['exec',container,'pg_dump','--username=postgres','--dbname=postgres','--no-owner','--format=plain']);
  assert.ok(dump.includes('CREATE POLICY'));assert.ok(dump.includes('ENABLE ROW LEVEL SECURITY'));assert.ok(dump.includes('Synthetic recovery message.'));
  await sql('postgres','create database restored template template0;');await sql('restored',dump);
  assert.deepEqual(await fingerprint('restored'),before);
  assert.equal(await sql('restored',"set role anon;select (public.get_email_sign_up_setup()->>'enabled')::boolean"),'f');
  assert.equal(await sql('restored',"set role anon;select count(*) from public.campuses c join public.universities u on u.id=c.university_id where u.slug like 'hec-%'"),'411');
  const emailEvent={user_id:id(901),authentication_method:'password',claims:{email:'recovery@synthetic.edu.pk',role:'authenticated',app_metadata:{provider:'email'}}};
  assert.deepEqual(JSON.parse(await sql('restored',`set role supabase_auth_admin;select public.university_google_access_token('${JSON.stringify(emailEvent)}'::jsonb)`)),{claims:emailEvent.claims});
  await assert.rejects(sql('restored','set role authenticated;select * from sathchalo_private.email_signup_admissions'),{code:'42501'});
  const metadata=await sql('restored',"select bool_and(relrowsecurity) from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname in('public','sathchalo_private') and relkind='r';");assert.equal(metadata,'t');
  await assert.rejects(sql('restored',asUser(t.otherCampus,`select public.get_ride('${t.ride}')`)),{code:'42501'});
  await assert.rejects(sql('restored',`set role authenticated;select * from sathchalo_private.private_identities;`),{code:'42501'});
  await sql('restored',asUser(t.driver,`select public.accept_booking('${id(101)}','${booking}')`));
  assert.equal(await sql('restored',`select seats_remaining from public.rides where id='${t.ride}'`),'0');
  assert.equal(await sql('restored',"select count(*) from public.audit_logs where action='booking.confirmed'"),'1');
  await sql('restored',asUser(t.alice,`select public.cancel_booking('${id(103)}','${booking}')`));
  assert.equal(await sql('restored',`select seats_remaining from public.rides where id='${t.ride}'`),'1');
  console.log(JSON.stringify({syntheticOnly:true,postgres:'17.12',dumpAndRestore:true,identicalTables:Object.keys(before).length,rlsPreserved:true,crossCampusDenied:true,privateIdentityDenied:true,exactRetryOnce:true,seatRestoration:true,hostPorts:0,network:'none',hostedAccess:false,binaryStorageBackedUp:false}));
}catch(e){console.error(JSON.stringify({recoveryPassed:false,code:e.code??e.name,privateOutputSuppressed:true}));process.exitCode=1;}
finally{if(container&&/^[a-f0-9]{64}$/.test(container)){try{await command(['rm','--force','--volumes',container]);console.log('Disposed only the recovery-test container and its temporary data.');}catch{console.error('Test-owned recovery container cleanup failed.');process.exitCode=1;}}}
