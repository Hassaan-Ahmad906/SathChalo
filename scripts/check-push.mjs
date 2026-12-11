// Anonymous authorization probes only. No token, account or notification write.
import { createRequire } from 'node:module';
const { readPublicSupabaseConfig } = createRequire(import.meta.url)('../src/lib/supabase/config.ts');
const config = readPublicSupabaseConfig(process.env.EXPO_PUBLIC_SUPABASE_URL, process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
if (!config) throw new Error('Public development Supabase configuration is required.');
const checks = [
  ['setup', 'get_push_setup', {}],
  ['register', 'register_push_device', { p_installation: '00000000-0000-4000-8000-000000000601', p_token: 'synthetic_fcm_device_token_0000000000000001' }],
  ['unregister', 'unregister_push_device', { p_installation: '00000000-0000-4000-8000-000000000601' }],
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
