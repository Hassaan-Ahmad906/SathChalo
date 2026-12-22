import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';

const db = new PGlite();
const id = (suffix) => `00000000-0000-4000-8000-${String(suffix).padStart(12, '0')}`;
const [alice, bob, north, south, northMain, southMain] = [1, 2, 11, 12, 21, 22].map(id);
const [submitted, second, incomplete, oversized, disguised] = [31, 32, 33, 34, 35].map(id);
const required = ['address_proof', 'cnic_back', 'cnic_front', 'student_card_front'];
// Dummy bytes exercise SQL boundaries. They represent no real identity.
const sealed = new Uint8Array(96).fill(0xa1);
const digest = new Uint8Array(32).fill(0xb2);
const otherDigest = new Uint8Array(32).fill(0xc3);
const submit = 'select public.submit_student_verification($1, $2, $3, $4, $5::smallint) as id';

async function asRole(role, user, run) {
  assert.ok(['anon', 'authenticated', 'service_role'].includes(role));
  await db.exec('begin');
  try {
    await db.exec(`set local role ${role}`);
    await db.query("select set_config('request.jwt.claim.sub', $1, true)", [user ?? '']);
    const result = await run();
    await db.exec('commit');
    return result;
  } catch (error) {
    await db.exec('rollback');
    throw error;
  }
}

async function addEvidence(request, kinds, { size = 64000, mime = 'image/jpeg' } = {}) {
  for (const kind of kinds) {
    await db.query("insert into storage.objects (bucket_id,name,metadata) values ('verification-evidence',$1,$2::jsonb)", [
      `${request}/${kind}.jpg`, JSON.stringify({ size, mimetype: mime }),
    ]);
  }
}

before(async () => {
  for (const file of [
    './auth-fixture.sql', './storage-fixture.sql',
    '../migrations/20261201000100_university_profile_foundation.sql',
    '../migrations/20261201000200_private_student_verification.sql',
  ]) await db.exec(await readFile(new URL(file, import.meta.url), 'utf8'));
  await db.query('insert into auth.users values ($1,$2),($3,$4)', [alice, 'alice@example.test', bob, 'bob@example.test']);
  await db.query("insert into public.universities (id, slug, name, is_active) values ($1,'north','North University',true),($2,'south','South University',true)", [north, south]);
  await db.query("insert into public.campuses (id, university_id, slug, name, city, is_active) values ($1,$2,'main','North Main','Lahore',true),($3,$4,'main','South Main','Karachi',true)", [northMain, north, southMain, south]);
  await db.query("insert into public.profiles (id, university_id, campus_id, full_name, student_no) values ($1,$2,$3,'Alice Demo','A01'),($4,$5,$6,'Bob Demo','B01')", [alice, north, northMain, bob, south, southMain]);
  await addEvidence(submitted, required);
  await addEvidence(second, required);
  await addEvidence(incomplete, required.slice(1));
  await addEvidence(oversized, required, { size: 500001 });
  await addEvidence(disguised, required, { mime: 'image/png' });
  await db.query("insert into storage.buckets (id,name,public) values ('test-other','test-other',true)");
  await db.query("insert into storage.objects (bucket_id,name) values ('test-other','fixture.jpg')");
});

after(async () => db.close());

test('only the trusted backend can submit, and clients can view only their own status', async () => {
  await assert.rejects(asRole('authenticated', alice, () => db.query(submit, [submitted, alice, sealed, digest, 1])), { code: '42501' });
  const result = await asRole('service_role', null, () => db.query(submit, [submitted, alice, sealed, digest, 1]));
  assert.deepEqual(result.rows, [{ id: submitted }]);
  await asRole('authenticated', alice, async () => {
    const requests = await db.query('select id, status, campus_id from public.verification_requests');
    assert.deepEqual(requests.rows, [{ id: submitted, status: 'pending', campus_id: northMain }]);
    assert.deepEqual((await db.query('select verification_status from public.profiles')).rows, [{ verification_status: 'pending' }]);
  });
  await asRole('authenticated', bob, async () => {
    assert.deepEqual((await db.query('select id from public.verification_requests')).rows, []);
  });
  await assert.rejects(asRole('anon', null, () => db.query('select id from public.verification_requests')), { code: '42501' });
  await assert.rejects(asRole('authenticated', alice, () => db.query("update public.verification_requests set status='verified'")), { code: '42501' });
});

test('retrying the same request records just one audit event, with identity and evidence hidden', async () => {
  const retry = await asRole('service_role', null, () => db.query(submit, [submitted, alice, sealed, digest, 1]));
  assert.deepEqual(retry.rows, [{ id: submitted }]);
  const audit = await db.query('select action, target_id, reason from public.audit_logs');
  assert.deepEqual(audit.rows, [{ action: 'student_verification.submitted', target_id: submitted, reason: null }]);
  const docs = await db.query('select kind from sathchalo_private.verification_documents where request_id=$1 order by kind', [submitted]);
  assert.deepEqual(docs.rows.map(({ kind }) => kind), required);
  await assert.rejects(asRole('authenticated', alice, () => db.query('select sealed_identity from sathchalo_private.private_identities')), { code: '42501' });
  await assert.rejects(asRole('authenticated', alice, () => db.query('select private_path from sathchalo_private.verification_documents')), { code: '42501' });
  await assert.rejects(asRole('service_role', null, () => db.query(submit, [submitted, bob, sealed, otherDigest, 1])), { code: '22023' });
});

test('missing, oversized, mismatched and duplicate-identity submissions roll back', async () => {
  for (const request of [incomplete, oversized, disguised]) {
    await assert.rejects(asRole('service_role', null, () => db.query(submit, [request, bob, sealed, otherDigest, 1])), { code: '22023' });
  }
  await assert.rejects(asRole('service_role', null, () => db.query(submit, [second, bob, sealed, digest, 1])), { code: '23505' });
  assert.deepEqual((await db.query('select id from public.verification_requests order by id')).rows, [{ id: submitted }]);
  assert.deepEqual((await db.query('select verification_status from public.profiles where id=$1', [bob])).rows, [{ verification_status: 'draft' }]);
  assert.deepEqual((await db.query('select count(*)::int as count from sathchalo_private.verification_documents')).rows, [{ count: 4 }]);
});

test('a permissive policy still exposes no verification file or bucket mutation', async () => {
  const config = await db.query("select public, file_size_limit::int, allowed_mime_types from storage.buckets where id='verification-evidence'");
  assert.deepEqual(config.rows, [{ public: false, file_size_limit: 500000, allowed_mime_types: ['image/jpeg', 'image/png'] }]);
  for (const role of ['anon', 'authenticated']) {
    await asRole(role, alice, async () => {
      assert.deepEqual((await db.query('select bucket_id from storage.objects')).rows, [{ bucket_id: 'test-other' }]);
      assert.equal((await db.query("update storage.buckets set public=true where id='verification-evidence'")).affectedRows, 0);
      assert.equal((await db.query("delete from storage.objects where bucket_id='verification-evidence'")).affectedRows, 0);
    });
    await assert.rejects(asRole(role, alice, () => db.query("insert into storage.objects (bucket_id,name) values ('verification-evidence','unauthorized.jpg')")), { code: '42501' });
  }
});
