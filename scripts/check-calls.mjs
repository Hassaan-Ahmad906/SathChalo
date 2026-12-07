// Anonymous signaling denials only. No account, call, token or media is created.
import { createRequire } from 'node:module';
const { readPublicSupabaseConfig } = createRequire(import.meta.url)('../src/lib/supabase/config.ts');
const config = readPublicSupabaseConfig(process.env.EXPO_PUBLIC_SUPABASE_URL, process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
if (!config) throw new Error('Public development Supabase configuration is required.');
const id = '00000000-0000-4000-8000-000000000001';
const checks = [
  ['get_call_availability', { p_booking_id: id }],
  ['request_call', { p_booking_id: id, p_operation_id: id, p_kind: 'voice' }],
  ['respond_to_call', { p_call_id: id, p_operation_id: id, p_accept: true }],
  ['end_call', { p_call_id: id, p_operation_id: id }],
  ['list_my_calls', { p_active_only: true, p_limit: 1 }],
  ['resolve_call_operation', { p_operation_id: id }],
];
for (const [name, body] of checks) {
  try {
    const r = await fetch(config.url + '/rest/v1/rpc/' + name, { method: 'POST', headers: { apikey: config.publishableKey, 'Content-Type': 'application/json' },
      body: JSON.stringify(body), signal: AbortSignal.timeout(12000) });
    const passed = [401, 403].includes(r.status); console.log(JSON.stringify({ check: 'anonymous_' + name + '_denied', passed, status: r.status })); if (!passed) process.exitCode = 1;
  } catch { console.log(JSON.stringify({ check: 'anonymous_' + name + '_denied', passed: false, reachable: false })); process.exitCode = 1; }
}
