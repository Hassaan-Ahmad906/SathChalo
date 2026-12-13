// Anonymous authorization probes only. No token, account or notification write.
import { createRequire } from 'node:module';
const { readPublicSupabaseConfig } = createRequire(import.meta.url)('../src/lib/supabase/config.ts');
const config = readPublicSupabaseConfig(process.env.EXPO_PUBLIC_SUPABASE_URL, process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
if (!config) throw new Error('Public development Supabase configuration is required.');
const checks = [
  ['setup', 'get_push_setup', {}],
  ['register', 'register_push_device', { p_installation: '00000000-0000-4000-8000-000000000601', p_token: 'synthetic_fcm_device_token_0000000000000001' }],
  ['unregister', 'unregister_push_device', { p_installation: '00000000-0000-4000-8000-000000000601' }],
  ['dispatch_claim', 'claim_push_work', { p_key: 'ab'.repeat(32) }],
  ['dispatch_prepare', 'prepare_push_delivery', { p_key: 'ab'.repeat(32), p_lease: '00000000-0000-4000-8000-000000000601',
    p_notification: '00000000-0000-4000-8000-000000000602', p_revision: 1, p_device: '00000000-0000-4000-8000-000000000603' }],
];
for (const [name, rpc, body] of checks) {
  try {
    const result = await fetch(config.url + '/rest/v1/rpc/' + rpc, { method: 'POST',
      headers: { apikey: config.publishableKey, 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(12000) });
    const passed = [401, 403].includes(result.status);
    console.log(JSON.stringify({ check: 'anonymous_push_' + name + '_denied', passed, status: result.status }));
    if (!passed) process.exitCode = 1;
  } catch {
    console.log(JSON.stringify({ check: 'anonymous_push_' + name + '_denied', passed: false, reachable: false })); process.exitCode = 1;
  }
}
for (const [name,headers] of [['missing_proof',{}],['browser_origin',{'Origin':'https://example.test','x-push-worker-key':'ab'.repeat(32)}]]) {
  try {
    const result=await fetch(config.url+'/functions/v1/push-worker',{method:'POST',headers:{'Content-Type':'application/json',...headers},body:'{}',signal:AbortSignal.timeout(12000)});
    const passed=result.status===403;console.log(JSON.stringify({check:'push_worker_'+name+'_denied',passed,status:result.status}));if(!passed)process.exitCode=1;
  }catch{console.log(JSON.stringify({check:'push_worker_'+name+'_denied',passed:false,reachable:false}));process.exitCode=1;}
}
