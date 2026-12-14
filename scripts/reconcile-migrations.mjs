// Default is read-only. --repair records verified existing DDL only; no db push.
import{readdirSync,writeFileSync,mkdirSync}from'node:fs';import{execFileSync}from'node:child_process';
const ref=new URL(process.env.EXPO_PUBLIC_SUPABASE_URL).hostname.split('.')[0];if(!/^[a-z0-9]{20}$/.test(ref))throw Error('Invalid development reference');
const repair=process.argv.slice(2);if(repair.some(v=>v!=='--repair')||repair.length>1)throw Error('Use --repair only after a read-only audit.');
const local=readdirSync('supabase/migrations').map(file=>/^([0-9]{14})_[A-Za-z0-9_]+\.sql$/.exec(file)?.[1]);
if(local.some(v=>!v)||new Set(local).size!==local.length)throw Error('Migration filenames need review.');local.sort();
function cli(args){return execFileSync('cmd.exe',['/d','/s','/c','npx.cmd --offline --yes supabase@3.5.0 '+args],{encoding:'utf8',stdio:['ignore','pipe','pipe'],timeout:120000,windowsHide:true});}
function query(sql){mkdirSync('.cache/supabase',{recursive:true});writeFileSync('.cache/supabase/history-read.sql',sql);return JSON.parse(cli('db query --remote='+ref+' --file .cache/supabase/history-read.sql --output json --read-only')).rows;}
function versions(){const exists=query("select to_regclass('supabase_migrations.schema_migrations') is not null present;")[0]?.present;return exists?query('select version from supabase_migrations.schema_migrations order by version;').map(r=>r.version):[];}
try{
 const remote=versions();if(remote.some(v=>!local.includes(v)))throw Error('Unknown remote version; no repair.');
 const missing=local.filter(v=>!remote.includes(v));
 if(repair.length&&missing.length){
   // Fresh independent comparison of definitions, columns, constraints, indexes,
   // trigger/RLS and grants before stamping manual historical applications.
   execFileSync(process.execPath,['--env-file-if-exists=.env','scripts/check-deployed-schema.mjs'],{stdio:['ignore','pipe','pipe'],timeout:180000,windowsHide:true});
   cli('migration repair --remote='+ref+' --status applied --yes '+missing.join(' '));
 }
 const current=repair.length?versions():remote,matched=current.length===local.length&&current.every((v,i)=>v===local[i]);
 console.log(JSON.stringify({localVersions:local.length,recordedVersions:current.length,unrecorded:local.length-current.length,repaired:repair.length?missing.length:0,matched,applicationDataChanged:false,schemaDdlReapplied:false}));
 if(!matched)process.exitCode=1;
}catch{console.error('Development migration bookkeeping failed; no private CLI output. Inspect history before another attempt.');process.exitCode=1;}
