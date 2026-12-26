import { execFileSync } from 'node:child_process';
const url = new URL(process.env.EXPO_PUBLIC_SUPABASE_URL), ref = url.hostname.split('.')[0], key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
if (!/^[a-z0-9]{20}$/.test(ref) || !key?.startsWith('sb_publishable_')) throw Error('Configure public development client');
let failed = false;
try {
  const raw = execFileSync('cmd.exe', ['/d', '/s', '/c', 'npx.cmd --offline --yes supabase@3.5.0 db query --remote=' + ref + ' --file supabase/checks/live-maps.sql --output json --read-only'], { windowsHide: true, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 120000 });
  const rows = JSON.parse(raw).rows; if (!Array.isArray(rows) || rows.length !== 1 || Object.values(rows[0]).some(v => v !== true)) throw Error();
  console.log(JSON.stringify({ metadata: rows[0], readOnly: true, applicationRowsRead: 0 }));
} catch { console.error('Map metadata check failed; private CLI output suppressed.'); failed = true; }
const id = '00000000-0000-4000-8000-000000000001';
for (const [name, body] of [
  ['reserve_map_route', {}], ['reserve_map_service', { p_actor: id, p_action: 'status' }], ['get_trip_route', { p_ride_id: id }], ['select_trip_route', { p_ride_id: id, p_revision: 1, p_mode: 'shortest' }], ['reserve_trip_route', { p_actor: id, p_ride_id: id, p_request_id: id }], ['begin_trip_location', { p_ride_id: id, p_session_id: id }], ['get_trip_locations', { p_ride_id: id }],
  ['stop_trip_location', { p_ride_id: id, p_session_id: id }], ['update_trip_location', { p_ride_id: id, p_session_id: id, p_latitude: 31.5, p_longitude: 74.3, p_accuracy: 10, p_sampled_at: new Date().toISOString() }],
  ['publish_mapped_ride', { p_operation_id: id, p_vehicle_id: id, p_origin: 'Synthetic public station', p_destination: 'Synthetic campus', p_departure_at: '2090-01-01T00:00:00Z', p_seats: 1, p_contribution: 0, p_pickups: [{ label: 'Synthetic public gate' }], p_route_plan: { origin: { latitude: 31.5, longitude: 74.3 }, destination: { latitude: 31.6, longitude: 74.4 }, mode: 'shortest' } }],
]) {
  try {
    const response = await fetch(url.origin + '/rest/v1/rpc/' + name, { method: 'POST', headers: { apikey: key, 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(12000) });
    const passed = [401, 403].includes(response.status); if (!passed) failed = true;
    console.log(JSON.stringify({ name: 'anonymous_' + name, passed, status: response.status }));
  } catch { failed = true; console.log(JSON.stringify({ name: 'anonymous_' + name, passed: false })); }
}
if (failed) process.exitCode = 1;
