import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { directoryId } from './build-university-directory.mjs';
export function campusSupplementSQL(data, baseline) {
  const hosts = new Set(['www.pu.edu.pk', 'campus.khanspur.pu.edu.pk', 'nust.edu.pk', 'cfd.nu.edu.pk']);
  const sources = new Set(data.sources.map(s => { const u = new URL(s.url); if (u.protocol !== 'https:' || !hosts.has(u.hostname) || u.username || u.password) throw Error('Untrusted campus source'); return s.url; }));
  const parents = new Set(baseline.universities.filter(u => u.status === 'listed').map(u => u.slug));
  const keys = new Set(baseline.campuses.map(c => c.universityKey + '/' + c.slug));
  const quote = v => { if (typeof v !== 'string' || v.trim().length < 2 || v.length > 180 || /[\x00-\x1f\x7f]/.test(v)) throw Error('Invalid campus text'); return "'" + v.replaceAll("'", "''") + "'"; };
  if (data.checkedOn !== '2026-12-28' || data.campuses.length !== 10) throw Error('Unreviewed supplement');
  const rows = data.campuses.map(c => {
    const key = c.universityKey + '/' + c.slug;
    if (!parents.has(c.universityKey) || keys.has(key) || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(c.slug) || !sources.has(c.sourceUrl)
      || !['listed', 'review_required', 'field_facility'].includes(c.status) || c.selectable !== (c.status === 'listed')) throw Error('Invalid campus policy');
    keys.add(key);
    return `('${directoryId('campus/' + key)}'::uuid,'${directoryId('university/' + c.universityKey)}'::uuid,${quote(c.slug)},${quote(c.name)},${quote(c.city)},${c.selectable})`;
  });
  const values = rows.join(',\n');
  return `-- Reviewed 28 December official-campus supplement. Additive only; no role/profile/approval updates.\nbegin;\ncreate temporary table reviewed_campuses(id uuid,university_id uuid,slug text,name text,city text,is_active boolean) on commit drop;\ninsert into reviewed_campuses values\n${values};\ndo $$ begin\nif exists(select 1 from reviewed_campuses e left join public.universities u on u.id=e.university_id where u.id is null or not u.is_active) then raise exception 'Reviewed parent unavailable'; end if;\nif exists(select 1 from reviewed_campuses e join public.campuses c on c.id=e.id where row(c.university_id,c.slug,c.name,c.city,c.is_active) is distinct from row(e.university_id,e.slug,e.name,e.city,e.is_active)) then raise exception 'Existing campus differs; review required'; end if;\nend $$;\ninsert into public.campuses(id,university_id,slug,name,city,is_active) select * from reviewed_campuses on conflict(id) do nothing;\ncommit;\n`;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const sql = campusSupplementSQL(JSON.parse(readFileSync('data/pakistan-campus-supplement.json', 'utf8')), JSON.parse(readFileSync('data/pakistan-universities.json', 'utf8')));
  const file = 'supabase/setup/pakistan-campus-supplement.sql';
  if (process.argv.includes('--check')) { if (readFileSync(file, 'utf8') !== sql) throw Error('Supplement differs'); } else writeFileSync(file, sql);
  console.log('Reviewed supplement: 10 records, 8 selectable, no existing campus or authority updates.');
}
