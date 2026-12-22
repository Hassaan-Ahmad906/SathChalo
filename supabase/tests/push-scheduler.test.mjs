import assert from 'node:assert/strict';
import { before,after,test } from 'node:test';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import { schemaSQL,fixtureSQL,ids as t,id } from './booking-fixture.mjs';
const db=new PGlite();after(()=>db.close());
const setup=(await readFile(new URL('../setup/push-worker-cron.sql',import.meta.url),'utf8')).replace(/^create extension[^\n]+\n/gm,'');
const enable=(await readFile(new URL('../setup/enable-development-push.sql',import.meta.url),'utf8')).replace(/^begin;|^commit;/gm,'');
before(async()=>{
  await db.exec(await schemaSQL());
  // Local stand-ins for managed extensions: the production tick is unchanged.
  // No network and only synthetic secrets are used in this isolated database.
  await db.exec(`create schema cron;create schema vault;create schema net;
    create table cron.job(jobid bigint generated always as identity primary key,jobname text unique,schedule text,command text,active boolean default true);
    create table cron.job_run_details(jobid bigint,start_time timestamptz);
    create function cron.schedule(text,text,text) returns bigint language sql as $$
      insert into cron.job(jobname,schedule,command) values($1,$2,$3) on conflict(jobname) do update set schedule=$2,command=$3 returning jobid$$;
    create table vault.secrets(id uuid primary key default gen_random_uuid(),decrypted_secret text,name text,description text);
    create view vault.decrypted_secrets as select * from vault.secrets;
    create function vault.create_secret(text,text,text) returns uuid language sql as $$
      insert into vault.secrets(decrypted_secret,name,description) values($1,$2,$3) returning id$$;
    create function vault.update_secret(uuid,text) returns void language sql as $$update vault.secrets set decrypted_secret=$2 where id=$1$$;
    create table net.requests(id bigint generated always as identity,url text,headers jsonb,body jsonb,timeout_milliseconds integer);
    create function net.http_post(url text,headers jsonb,body jsonb,timeout_milliseconds integer) returns bigint language sql as $$
      insert into net.requests(url,headers,body,timeout_milliseconds) values($1,$2,$3,$4) returning id$$;
    set sathchalo.push_worker_url='https://abcdefghijklmnopqrst.supabase.co/functions/v1/push-worker';`);
  await db.exec(setup);
});
async function fixture(run){await db.exec('begin');try{await db.exec(fixtureSQL());await db.exec('truncate net.requests');await run();}finally{await db.exec('rollback');}}
const tick=()=>db.exec('select sathchalo_private.tick_push_worker()');
const count=async()=>Number((await db.query('select count(*) n from net.requests')).rows[0].n);
test('scheduler warmup dispatches a short-lived proof, consumes budget and stops all idle HTTP',()=>fixture(async()=>{
  await tick();assert.equal(await count(),1);
  const request=(await db.query('select * from net.requests')).rows[0];assert.deepEqual(request.body,{});
  const proof=request.headers['x-push-worker-key'];assert.match(proof,/^[a-f0-9]{64}$/);
  assert.notEqual(proof,(await db.query('select decrypted_secret from vault.secrets')).rows[0].decrypted_secret);
  assert.equal((await db.query('select dispatch_count n from sathchalo_private.push_control')).rows[0].n,1);
  await db.exec("update sathchalo_private.push_control set last_dispatch_at=clock_timestamp()-interval '10 seconds'");
  await tick();assert.equal(await count(),1,'A pending cold-start proof must not be rotated by the next tick');
  await db.exec("update sathchalo_private.push_control set wake_until=null,last_dispatch_at=clock_timestamp()-interval '10 seconds'");
  await tick();assert.equal(await count(),1);
}));
test('no devices, unreadable/read notifications, disabled state and exhausted budget do not create traffic',()=>fixture(async()=>{
  await db.exec(`update sathchalo_private.push_control set enabled=true,wake_until=null;
    set local role authenticated;select set_config('request.jwt.claim.sub','${t.alice}',true);
    select public.request_booking('${id(100)}','${t.ride}','${t.pickup}');reset role;`);
  await tick();assert.equal(await count(),0);
  await db.exec(`set local role authenticated;select set_config('request.jwt.claim.sub','${t.driver}',true);
    select public.register_push_device('${id(601)}','synthetic_fcm_scheduler_token_0000000000001');reset role;`);
  await db.exec('update public.notifications set read_at=clock_timestamp()');await tick();assert.equal(await count(),0);
  await db.exec('update public.notifications set read_at=null');await tick();assert.equal(await count(),1);
  await db.exec("update sathchalo_private.push_control set dispatch_count=1600,last_dispatch_at=clock_timestamp()-interval '10 seconds'");
  await tick();assert.equal(await count(),1);
  await db.exec("update sathchalo_private.push_control set budget_month='2020-01-01',worker_key_expires_at=clock_timestamp()-interval '1 second'");await tick();assert.equal(await count(),2);
}));
test('enabling requires fresh actual worker and scheduler health; public/app roles cannot warm or tick',()=>fixture(async()=>{
  await db.exec('savepoint enable_attempt');await assert.rejects(db.exec(enable));await db.exec('rollback to savepoint enable_attempt');
  await db.exec("update sathchalo_private.push_control set scheduler_last_tick=clock_timestamp(),worker_last_success=clock_timestamp()");
  await db.exec(enable);
  assert.equal((await db.query('select enabled from sathchalo_private.push_control')).rows[0].enabled,true);
  for(const role of ['anon','authenticated']){
    const privileges=(await db.query(`select has_function_privilege('${role}','public.warm_push_worker()','execute') warm,
      has_function_privilege('${role}','sathchalo_private.tick_push_worker()','execute') tick`)).rows[0];
    assert.deepEqual(privileges,{warm:false,tick:false});
  }
}));
