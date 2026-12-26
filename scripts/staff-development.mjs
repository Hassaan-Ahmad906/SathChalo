// Authorized development project only. Fixed operations; never print CLI secrets.
import {execFileSync} from 'node:child_process';
const ref=new URL(process.env.EXPO_PUBLIC_SUPABASE_URL).hostname.split('.')[0];
if(!/^[a-z0-9]{20}$/.test(ref))throw Error('Invalid development reference');
const mode=process.argv[2],files={counts:'supabase/migrations/20261226000500_staff_queue_counts.sql',fallback:'supabase/migrations/20261226000200_review_fallbacks.sql',operations:'supabase/migrations/20261226000300_staff_operations.sql',restore:'supabase/migrations/20261226000400_staff_restore_capability.sql',check:'supabase/checks/staff-operations.sql',record:'supabase/setup/record-staff-operations.sql'};
function cli(args){return execFileSync('cmd.exe',['/d','/s','/c','npx.cmd --offline --yes supabase@3.5.0 '+args],{windowsHide:true,encoding:'utf8',stdio:['ignore','pipe','pipe'],timeout:120000});}
try{
 if(mode==='deploy'){
  for(const name of ['staff-workflows','staff-verification','review-student-verification','driver-staff-verification']){cli('functions deploy '+name+' --use-api --yes --remote='+ref);console.log(JSON.stringify({development:true,deployed:name,providerSettingsChanged:false}));}
 }else if(Object.hasOwn(files,mode)&&process.argv.length===3){
  if(mode==='record')execFileSync(process.execPath,['--env-file-if-exists=.env','scripts/check-deployed-schema.mjs'],{stdio:['ignore','pipe','pipe'],windowsHide:true,timeout:180000});
  const value=cli('db query --remote='+ref+' --file '+files[mode]+' --yes --output json'+(mode==='check'?' --read-only':''));
  if(mode==='check'){const rows=JSON.parse(value).rows;if(!Array.isArray(rows)||rows.length!==1||Object.values(rows[0]).some(v=>v!==true))throw Error();console.log(JSON.stringify({development:true,metadataFlags:Object.keys(rows[0]).length,passed:true,applicationRowsRead:0}));}
  else console.log(JSON.stringify({development:true,applied:mode,authSettingsChanged:false,staffAssignmentsChanged:false,secretsOutput:false}));
 }else throw Error();
}catch{console.error('Development staff operation failed. Inspect metadata before any retry; private CLI output suppressed.');process.exitCode=1;}
