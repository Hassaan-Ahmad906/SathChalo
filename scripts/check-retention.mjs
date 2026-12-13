import{createRequire}from'node:module';
const{readPublicSupabaseConfig}=createRequire(import.meta.url)('../src/lib/supabase/config.ts');
const config=readPublicSupabaseConfig(process.env.EXPO_PUBLIC_SUPABASE_URL,process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
if(!config)throw Error('Public development configuration required.');
const uuid='00000000-0000-4000-8000-000000000101',key='a'.repeat(64);
const checks=[['anonymous_retention_claim','/rest/v1/rpc/claim_evidence_retention',{p_key:key},{}],
 ['anonymous_retention_prepare','/rest/v1/rpc/prepare_evidence_retention',{p_key:key,p_lease:uuid,p_kind:'student',p_request:uuid},{}],
 ['anonymous_retention_finish','/rest/v1/rpc/finish_evidence_retention',{p_key:key,p_lease:uuid,p_kind:'student',p_request:uuid},{}],
 ['anonymous_retention_release','/rest/v1/rpc/release_evidence_retention',{p_key:key,p_lease:uuid},{}],
 ['retention_worker_no_proof','/functions/v1/evidence-retention',{},{}],['retention_worker_invalid_proof','/functions/v1/evidence-retention',{}, {'x-retention-key':key}]];
for(const[check,path,body,headers]of checks){try{const r=await fetch(config.url+path,{method:'POST',headers:{apikey:config.publishableKey,'Content-Type':'application/json',...headers},body:JSON.stringify(body),signal:AbortSignal.timeout(12000)});const passed=[401,403].includes(r.status);console.log(JSON.stringify({check,passed,status:r.status}));if(!passed)process.exitCode=1;}catch{console.log(JSON.stringify({check,passed:false,reachable:false}));process.exitCode=1;}}
