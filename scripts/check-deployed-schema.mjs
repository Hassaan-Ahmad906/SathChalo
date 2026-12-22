// Read-only development metadata audit. No hosted application rows or secrets.
import{readFileSync,writeFileSync,mkdirSync}from'node:fs';import{execFileSync}from'node:child_process';
import{PGlite}from'@electric-sql/pglite';import{schemaSQL}from'../supabase/tests/booking-fixture.mjs';
const ref=new URL(process.env.EXPO_PUBLIC_SUPABASE_URL).hostname.split('.')[0];if(!/^[a-z0-9]{20}$/.test(ref))throw Error('Invalid development reference');
const db=new PGlite();
try{
 await db.exec(await schemaSQL());
 const scheduler=readFileSync('supabase/setup/push-worker-cron.sql','utf8'),start=scheduler.indexOf('create or replace function public.warm_push_worker()'),end=scheduler.indexOf('do $job$',start);
 if(start<0||end<=start)throw Error();await db.exec(scheduler.slice(start,end));
 const sql=readFileSync('supabase/checks/schema-contract.sql','utf8');
 const expected=(await db.query(sql)).rows;
 const raw=execFileSync('cmd.exe',['/d','/s','/c','npx.cmd --offline --yes supabase@3.5.0 db query --remote='+ref+' --file supabase/checks/schema-contract.sql --output json --read-only'],{encoding:'utf8',stdio:['ignore','pipe','pipe'],timeout:120000,windowsHide:true});
 const actual=JSON.parse(raw).rows;if(!Array.isArray(actual))throw Error();
 const key=x=>x.kind+':'+x.name,remote=new Map(actual.map(x=>[key(x),x.fingerprint])),local=new Map(expected.map(x=>[key(x),x.fingerprint]));
 const missing=expected.filter(x=>!remote.has(key(x))).map(key),changed=expected.filter(x=>remote.has(key(x))&&remote.get(key(x))!==x.fingerprint).map(key),extra=actual.filter(x=>!local.has(key(x))).map(key);
 const report={readOnly:true,localContracts:expected.length,remoteContracts:actual.length,missing,changed,extra,schedulerFunctionBodiesCompared:false,applicationRowsRead:0};
 mkdirSync('.cache/supabase',{recursive:true});writeFileSync('.cache/supabase/schema-contract-result.json',JSON.stringify(report,null,2));
 console.log(JSON.stringify({...report,missing:missing.slice(0,10),changed:changed.slice(0,10),extra:extra.slice(0,10),missingCount:missing.length,changedCount:changed.length,extraCount:extra.length}));if(missing.length||changed.length||extra.length)process.exitCode=1;
}catch{console.error('Read-only schema audit failed; private CLI output suppressed.');process.exitCode=1;}
finally{await db.close();}
