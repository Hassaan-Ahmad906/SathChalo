import assert from 'node:assert/strict';
import { before, after, test } from 'node:test';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { schemaSQL, fixtureSQL, ids as t } from './booking-fixture.mjs';
import { directorySQL, directoryId } from '../../scripts/build-university-directory.mjs';
const data = JSON.parse(readFileSync('data/pakistan-universities.json', 'utf8'));
const sql = readFileSync('supabase/setup/pakistan-directory.sql', 'utf8');
const db = new PGlite();
before(async () => { await db.exec(await schemaSQL()); await db.exec(fixtureSQL()); await db.exec(sql); });
after(() => db.close());

test('reviewed directory reproduces its import and every campus has its exact parent', async () => {
  assert.equal(directorySQL(data), sql);
  assert.equal(data.universities.length, 286);
  assert.equal(data.campuses.length, 487);
  const result = await db.query("select count(*)::int n from public.campuses c join public.universities u on u.id=c.university_id where u.slug like 'hec-%'");
  assert.equal(result.rows[0].n, 487);
  for (const key of ['punjab-university-of-the-punjab', 'islamabad-capital-territory-comsats', 'sindh-iqra-university']) {
    assert.ok(data.campuses.some(c => c.universityKey === key && c.kind === 'subcampus'));
  }
});
test('public directory excludes restricted, historical, conditional and study-centre locations', async () => {
  await db.exec('begin; set local role anon');
  try {
    const rows = (await db.query("select c.id from public.campuses c join public.universities u on u.id=c.university_id where u.slug like 'hec-%'")).rows;
    assert.equal(rows.length, 403);
    const ids = new Set(rows.map(r => r.id));
    for (const c of data.campuses) assert.equal(ids.has(directoryId('campus/' + c.universityKey + '/' + c.slug)), c.selectable);
    await assert.rejects(db.exec("update public.campuses set is_active=true"), { code: '42501' });
  } finally { await db.exec('rollback'); }
});
test('idempotent additive import preserves existing pilot profiles, scopes and approvals', async () => {
  const snapshot = async () => (await db.query('select * from public.profiles order by id')).rows;
  const before = await snapshot();
  await db.exec(sql);
  assert.deepEqual(await snapshot(), before);
  assert.equal((await db.query('select verification_status from public.profiles where id=$1', [t.alice])).rows[0].verification_status, 'verified');
  assert.equal((await db.query('select count(*)::int n from public.staff_assignments')).rows[0].n, 0);
});
test('directory source, relationship and active-policy tampering fail before import', () => {
  for (const mutate of [x => { x.campuses[0].universityKey = 'unknown'; }, x => { x.campuses[0].selectable = false; },
    x => { x.universities[0].sourceUrl = 'https://attacker.test/'; }, x => { x.universities.push(x.universities[0]); }]) {
    const changed = structuredClone(data); mutate(changed); assert.throws(() => directorySQL(changed));
  }
});
