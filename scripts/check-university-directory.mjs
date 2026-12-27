// Public read-only audit. No Auth users, private evidence or account data.
import { readFileSync } from 'node:fs';
import { directoryId } from './build-university-directory.mjs';
const data = JSON.parse(readFileSync('data/pakistan-universities.json', 'utf8'));
const base = process.env.EXPO_PUBLIC_SUPABASE_URL, key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
try {
  const get = async (table, fields) => {
    const r = await fetch(base + '/rest/v1/' + table + '?select=' + fields + '&limit=1000', { headers: { apikey: key }, signal: AbortSignal.timeout(15000) });
    if (!r.ok) throw Error(); const rows = await r.json();
    if (!Array.isArray(rows) || rows.length >= 1000) throw Error(); return rows;
  };
  const [universities, campuses] = await Promise.all([get('universities', 'id,slug,name'), get('campuses', 'id,university_id,slug,name,city')]);
  let matchedUniversities = 0, matchedCampuses = 0;
  for (const u of data.universities) {
    const found = universities.find(v => v.id === directoryId('university/' + u.slug));
    if (u.status !== 'listed') { if (found) throw Error(); continue; }
    if (!found || found.name !== u.name || found.slug !== 'hec-' + u.slug) throw Error(); matchedUniversities++;
  }
  const extra = JSON.parse(readFileSync('data/pakistan-campus-supplement.json', 'utf8'));
  for (const c of [...data.campuses, ...extra.campuses]) {
    const found = campuses.find(v => v.id === directoryId('campus/' + c.universityKey + '/' + c.slug));
    if (!c.selectable) { if (found) throw Error(); continue; }
    if (!found || found.university_id !== directoryId('university/' + c.universityKey) || found.name !== c.name || found.city !== c.city || found.slug !== c.slug) throw Error(); matchedCampuses++;
  }
  console.log(JSON.stringify({ readOnly: true, matchedUniversities, matchedCampuses, inactiveLocationsHidden: true, privateRowsRead: 0 }));
} catch { console.error('Public directory audit did not match the reviewed dataset. No keys or response values printed.'); process.exitCode = 1; }
