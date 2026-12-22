import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { before, after, test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';

const db = new PGlite();
const id = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const [alice, bob, university, campus] = [1, 2, 11, 21].map(id);
const begin = 'select public.begin_student_verification_upload($1) as id';
const abort = 'select public.abort_student_verification_upload($1,$2) as safe';
const submit = 'select public.submit_student_verification($1,$2,$3,$4,$5::smallint) as id';
async function role(name, run) {
  await db.exec('begin');
  try {
    assert.ok(['anon', 'authenticated', 'service_role'].includes(name));
    await db.exec(`set local role ${name}`);
    const result = await run();
    await db.exec('commit');
    return result;
  } catch (error) { await db.exec('rollback'); throw error; }
}
const server = (sql, values) => role('service_role', () => db.query(sql, values));
before(async () => {
  for (const file of ['./auth-fixture.sql', './storage-fixture.sql',
    '../migrations/20261201000100_university_profile_foundation.sql',
    '../migrations/20261201000200_private_student_verification.sql',
    '../migrations/20261201000300_verification_upload_admission.sql']) {
    await db.exec(await readFile(new URL(file, import.meta.url), 'utf8'));
  }
  await db.query('insert into auth.users values ($1,$2),($3,$4)', [alice, 'alice@example.test', bob, 'bob@example.test']);
  await db.query("insert into public.universities(id,slug,name,is_active) values($1,'demo','Demo University',true)", [university]);
  await db.query("insert into public.campuses(id,university_id,slug,name,city,is_active) values($1,$2,'main','Demo Campus','Lahore',true)", [campus, university]);
  await db.query("insert into public.profiles(id,university_id,campus_id,full_name,student_no) values($1,$3,$4,'Alice Demo','A01'),($2,$3,$4,'Bob Demo','B01')", [alice, bob, university, campus]);
});
after(() => db.close());

test('admission is server-only, account-bound and limited across workers', async () => {
  for (const name of ['anon', 'authenticated']) {
    await assert.rejects(role(name, () => db.query(begin, [alice])), { code: '42501' });
    await assert.rejects(role(name, () => db.query('select * from sathchalo_private.verification_upload_attempts')), { code: '42501' });
    await assert.rejects(role(name, () => db.query(abort, [id(99), alice])), { code: '42501' });
  }
  const attempt = (await server(begin, [alice])).rows[0].id;
  await assert.rejects(server(begin, [alice]), { code: 'P0001' });
  assert.equal((await server(abort, [attempt, bob])).rows[0].safe, false);
  assert.equal((await server(abort, [attempt, alice])).rows[0].safe, true);
  // A failed attempt retains its cooldown and rate-limit record.
  await assert.rejects(server(begin, [alice]), { code: 'P0001' });
  await db.query("update sathchalo_private.verification_upload_attempts set created_at=now()-interval '2 minutes' where request_id=$1", [attempt]);
  for (let n = 0; n < 4; n++) {
    const next = (await server(begin, [alice])).rows[0].id;
    assert.notEqual(next, attempt);
    await server(abort, [next, alice]);
    await db.query("update sathchalo_private.verification_upload_attempts set created_at=now()-interval '2 minutes' where request_id=$1", [next]);
  }
  await assert.rejects(server(begin, [alice]), { code: 'P0001' });
});

test('only a live admitted attempt can finalize, and ambiguous retries cannot delete evidence', async () => {
  const sealed = new Uint8Array(96).fill(1), digest = new Uint8Array(32).fill(2);
  await assert.rejects(server(submit, [id(99), bob, sealed, digest, 1]), { code: '22023' });
  await assert.rejects(role('service_role', () => db.query('select sathchalo_private.submit_student_verification($1,$2,$3,$4,$5::smallint)', [id(99), bob, sealed, digest, 1])), { code: '42501' });
  const attempt = (await server(begin, [bob])).rows[0].id;
  for (const kind of ['cnic_front', 'cnic_back', 'student_card_front', 'address_proof']) {
    await db.query("insert into storage.objects(bucket_id,name,metadata) values('verification-evidence',$1,$2)", [`${attempt}/${kind}.jpg`, { size: 64000, mimetype: 'image/jpeg' }]);
  }
  await assert.rejects(server(submit, [attempt, alice, sealed, digest, 1]), { code: '22023' });
  assert.equal((await server(submit, [attempt, bob, sealed, digest, 1])).rows[0].id, attempt);
  assert.equal((await server(abort, [attempt, bob])).rows[0].safe, false);
  assert.equal((await server(submit, [attempt, bob, sealed, digest, 1])).rows[0].id, attempt);
  assert.equal((await db.query("select count(*)::int as count from public.audit_logs where action='student_verification.submitted'")).rows[0].count, 1);
  await assert.rejects(server(begin, [bob]), { code: '22023' });
});

test('expired and failed attempts cannot be submitted', async () => {
  await db.query("update sathchalo_private.verification_upload_attempts set created_at=now()-interval '2 hours', expires_at=now()-interval '1 hour' where user_id=$1", [alice]);
  const expired = (await server(begin, [alice])).rows[0].id;
  await db.query("update sathchalo_private.verification_upload_attempts set expires_at=now()-interval '1 second' where request_id=$1", [expired]);
  const args = [expired, alice, new Uint8Array(96), new Uint8Array(32), 1];
  await assert.rejects(server(submit, args), { code: '22023' });
  assert.equal((await server(abort, [expired, alice])).rows[0].safe, true);
  await assert.rejects(server(submit, args), { code: '22023' });
  assert.equal((await db.query('select count(*)::int as count from public.verification_requests where user_id=$1', [alice])).rows[0].count, 0);
});
