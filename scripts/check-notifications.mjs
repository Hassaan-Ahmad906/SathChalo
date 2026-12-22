// Anonymous authorization checks only. No account sign-in or real notification mutation.
import { createRequire } from 'node:module';
const { readPublicSupabaseConfig } = createRequire(import.meta.url)('../src/lib/supabase/config.ts');
const config = readPublicSupabaseConfig(process.env.EXPO_PUBLIC_SUPABASE_URL, process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
if (!config) throw new Error('Public development Supabase configuration is required.');
const checks = [['inbox', 'list_my_notifications', { p_limit: 1 }], ['acknowledgment', 'read_notification', { p_notification_id: '00000000-0000-4000-8000-000000000001', p_revision: '1' }]];
for (const [name, rpc, body] of checks) {
  try { const r = await fetch(config.url + '/rest/v1/rpc/' + rpc, { method: 'POST', headers: { apikey: config.publishableKey, 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(12000) });
    const passed = [401, 403].includes(r.status); console.log(JSON.stringify({ check: 'anonymous_notification_' + name + '_denied', passed, status: r.status })); if (!passed) process.exitCode = 1;
  } catch { console.log(JSON.stringify({ check: 'anonymous_notification_' + name + '_denied', passed: false, reachable: false })); process.exitCode = 1; }
}
