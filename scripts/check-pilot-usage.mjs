import{execFileSync}from'node:child_process';import{writeFileSync,mkdirSync}from'node:fs';
const ref=new URL(process.env.EXPO_PUBLIC_SUPABASE_URL).hostname.split('.')[0];if(!/^[a-z0-9]{20}$/.test(ref))throw Error('Invalid development reference');
try{
 const raw=execFileSync('cmd.exe',['/d','/s','/c','npx.cmd --offline --yes supabase@3.5.0 db query --remote='+ref+' --file supabase/checks/pilot-usage.sql --output json --read-only'],{encoding:'utf8',stdio:['ignore','pipe','pipe'],timeout:120000,windowsHide:true});
 const row=JSON.parse(raw).rows?.[0];if(!row)throw Error();
 const numeric=['accounts','profiles','rides','bookings','evidence_objects','evidence_bytes','database_bytes','active_calls','active_push_devices'];
 if(numeric.some(k=>!Number.isSafeInteger(Number(row[k]))||Number(row[k])<0)||['calling_enabled','push_enabled','evidence_deletion_enabled'].some(k=>typeof row[k]!=='boolean'))throw Error();
 const limits={accounts:30,rides:50,bookings:100,evidence_bytes:120000000,database_bytes:500000000};
 const budgets=Object.entries(limits).map(([metric,limit])=>({metric,used:Number(row[metric]),pilotBudget:limit,percent:Math.round(Number(row[metric])/limit*10000)/100}));
 const report={readOnly:true,aggregateOnly:true,inventory:row,budgets,reviewAt50:budgets.some(b=>b.percent>=50),pauseDiscretionaryAt80:budgets.some(b=>b.percent>=80),billingChanged:false,providerDashboardStillRequired:true};
 mkdirSync('.cache/supabase',{recursive:true});writeFileSync('.cache/supabase/pilot-usage-result.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));
}catch{console.error('Read-only pilot usage check failed; private CLI output suppressed.');process.exitCode=1;}
