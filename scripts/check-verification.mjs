const root = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
if (!root || !key?.startsWith('sb_publishable_')) throw new Error('Configure the public development Supabase values first.');
const parsed = new URL(root);
if (parsed.protocol !== 'https:' || parsed.origin !== root || parsed.username || parsed.password) throw new Error('Invalid development project URL.');
const headers = { apikey: key };
const checks = [
  { name: 'university_catalog', path: '/rest/v1/universities?select=id&limit=1', accepts: [200], catalog: true },
  { name: 'campus_catalog', path: '/rest/v1/campuses?select=id&limit=1', accepts: [200], catalog: true },
  { name: 'anonymous_profiles_denied', path: '/rest/v1/profiles?select=id&limit=1', accepts: [401, 403] },
  { name: 'verification_handler', path: '/functions/v1/submit-student-verification', accepts: [405], message: 'Use POST to submit verification.' },
  { name: 'verification_requires_auth', path: '/functions/v1/submit-student-verification', method: 'POST', accepts: [401] },
  { name: 'staff_review_handler', path: '/functions/v1/review-student-verification', accepts: [405], message: 'Use POST to review verification.' },
  { name: 'staff_review_requires_auth', path: '/functions/v1/review-student-verification', method: 'POST', accepts: [401] },
  { name: 'staff_viewer_handler', path: '/functions/v1/staff-verification', accepts: [405], message: 'Use POST to access staff verification.' },
  { name: 'staff_viewer_requires_auth', path: '/functions/v1/staff-verification', method: 'POST', accepts: [401] },
  { name: 'driver_upload_handler', path: '/functions/v1/submit-driver-verification', accepts: [405], message: 'Use POST to submit driver verification.' },
  { name: 'driver_upload_requires_auth', path: '/functions/v1/submit-driver-verification', method: 'POST', accepts: [401] },
  { name: 'driver_staff_handler', path: '/functions/v1/driver-staff-verification', accepts: [405], message: 'Use POST to review driver verification.' },
  { name: 'driver_staff_requires_auth', path: '/functions/v1/driver-staff-verification', method: 'POST', accepts: [401] },
];
for (const check of checks) {
  try {
    const response = await fetch(root + check.path, { method: check.method ?? 'GET', headers, signal: AbortSignal.timeout(12000) });
    let passed = check.accepts.includes(response.status), hasRows;
    if (check.catalog && response.ok) { const data = await response.json(); hasRows = Array.isArray(data) && data.length > 0; }
    if (check.message) passed &&= (await response.json()).error === check.message;
    console.log(JSON.stringify({ check: check.name, passed, status: response.status, ...(hasRows === undefined ? {} : { hasRows }) }));
    if (!passed) process.exitCode = 1;
  } catch { console.log(JSON.stringify({ check: check.name, passed: false, reachable: false })); process.exitCode = 1; }
}
// This checks public reachability and denial boundaries, not authenticated RLS,
// server secret correctness, image uploads or review authorization.
