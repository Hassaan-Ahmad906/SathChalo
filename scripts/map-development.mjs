// Approved development project only. No secrets or application rows in output.
import { execFileSync } from 'node:child_process';
const ref = new URL(process.env.EXPO_PUBLIC_SUPABASE_URL).hostname.split('.')[0];
if (!/^[a-z0-9]{20}$/.test(ref)) throw Error('Invalid development reference');
const [mode] = process.argv.slice(2), files = { routes: 'supabase/migrations/20261225000100_public_road_plans.sql', locations: 'supabase/migrations/20261225000200_private_trip_locations.sql', expiry: 'supabase/setup/trip-location-expiry.sql', integrated: 'supabase/migrations/20261225000300_integrated_map_requests.sql', shared: 'supabase/migrations/20261226000100_shared_trip_routes.sql' };
if (!Object.hasOwn(files, mode) || process.argv.length !== 3) throw Error('Select routes, locations, expiry, integrated or shared');
try {
  execFileSync('cmd.exe', ['/d', '/s', '/c', 'npx.cmd --offline --yes supabase@3.5.0 db query --remote=' + ref + ' --file ' + files[mode] + ' --yes --output json'], { windowsHide: true, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 120000 });
  console.log(JSON.stringify({ development: true, applied: mode, applicationDataRead: false, secretsOutput: false }));
} catch { console.error('Development map change failed; inspect metadata before retrying. Private CLI output suppressed.'); process.exitCode = 1; }
