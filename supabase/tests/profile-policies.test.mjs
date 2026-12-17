import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';

const db = new PGlite();
const id = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const [alice, bob, reviewer, carol] = [1, 2, 3, 4].map(id);
const [north, south, inactive] = [11, 12, 13].map(id);
const [northMain, southMain, northClosed, inactiveMain] = [21, 22, 23, 24].map(id);
const insertProfile = `insert into public.profiles (id, university_id, campus_id, full_name, student_no) values ($1,$2,$3,$4,$5)`;

async function asRole(role, userId, run) {
  assert.ok(['anon', 'authenticated', 'service_role'].includes(role));
  await db.exec('begin');
  try {
    await db.exec(`set local role ${role}`);
    await db.query("select set_config('request.jwt.claim.sub', $1, true)", [userId ?? '']);
    return await run();
  } finally {
    await db.exec('rollback');
  }
}

async function rejectAs(role, userId, query, parameters, code = '42501') {
  await assert.rejects(asRole(role, userId, () => db.query(query, parameters)), { code });
}

before(async () => {
  for (const file of ['./auth-fixture.sql', '../migrations/20261201000100_university_profile_foundation.sql']) {
    await db.exec(await readFile(new URL(file, import.meta.url), 'utf8'));
  }
  await db.query('insert into auth.users values ($1,$2),($3,$4),($5,$6),($7,$8)', [alice, 'alice@example.test', bob, 'bob@example.test', reviewer, 'reviewer@example.test', carol, 'carol@example.test']);
  await db.query(`insert into public.universities (id,slug,name,is_active) values ($1,'north','North University',true),($2,'south','South University',true),($3,'inactive','Inactive University',false)`, [north, south, inactive]);
  await db.query(`insert into public.campuses (id,university_id,slug,name,city,is_active) values
    ($1,$2,'main','North Main','Lahore',true),($3,$4,'main','South Main','Karachi',true),
    ($5,$2,'closed','North Closed','Lahore',false),($6,$7,'main','Inactive Main','Quetta',true)`, [northMain, north, southMain, south, northClosed, inactiveMain, inactive]);
  await db.query(insertProfile, [alice, north, northMain, 'Alice Demo', 'DEMO-01']);
  await db.query(insertProfile, [bob, south, southMain, 'Bob Demo', 'DEMO-01']);
  await db.query(`insert into public.staff_assignments (user_id,role,university_id,campus_id) values ($1,'university_admin',$2,$3)`, [reviewer, north, northMain]);
  await db.query(`insert into public.audit_logs (actor_id,action,target_type,target_id) values ($1,'fixture.created','profile',$2)`, [reviewer, alice]);
});

after(async () => db.close());

test('directory exposes only active universities and active campuses belonging to them', async () => {
  await asRole('anon', null, async () => {
    const universities = await db.query('select id from public.universities order by id');
    const campuses = await db.query('select id from public.campuses order by id');
    assert.deepEqual(universities.rows.map(({ id }) => id), [north, south]);
    assert.deepEqual(campuses.rows.map(({ id }) => id), [northMain, southMain]);
  });
  await rejectAs('anon', null, 'select id from public.profiles');
  await rejectAs('authenticated', alice, 'update public.universities set is_active = false');
});

test('only the owner sees and edits their draft, unless it is review-locked', async () => {
  await asRole('authenticated', alice, async () => {
    const profiles = await db.query('select id from public.profiles');
    assert.deepEqual(profiles.rows, [{ id: alice }]);
    assert.equal((await db.query("update public.profiles set full_name='Changed' where id=$1", [bob])).affectedRows, 0);
    const own = await db.query("update public.profiles set full_name='Changed' where id=$1 returning full_name, updated_at > created_at as touched", [alice]);
    assert.deepEqual(own.rows, [{ full_name: 'Changed', touched: true }]);
  });
  for (const status of ['pending', 'verified', 'suspended', 'deactivated', 'rejected']) {
    await db.query(`update public.profiles set verification_status=$1, verified_by=$2, verified_at=now(), verification_valid_until=now()+interval '1 day' where id=$3`, [status, reviewer, alice]);
    await asRole('authenticated', alice, async () => {
      assert.equal((await db.query("update public.profiles set full_name='Changed' where id=$1", [alice])).affectedRows, status === 'rejected' ? 1 : 0);
    });
  }
  await db.query("update public.profiles set verification_status='draft', verified_by=null, verified_at=null, verification_valid_until=null where id=$1", [alice]);
});

test('profile creation rejects a foreign user, inactive campus and mismatched university', async () => {
  await asRole('authenticated', carol, async () => {
    await db.query(insertProfile, [carol, north, northMain, 'Carol Demo', 'DEMO-01']);
    const created = await db.query('select verification_status from public.profiles');
    assert.deepEqual(created.rows, [{ verification_status: 'draft' }]);
  });
  await rejectAs('authenticated', alice, insertProfile, [carol, north, northMain, 'Carol Demo', 'DEMO-02']);
  await rejectAs('authenticated', carol, insertProfile, [carol, north, northClosed, 'Carol Demo', 'DEMO-02']);
  await rejectAs('authenticated', carol, insertProfile, [carol, inactive, inactiveMain, 'Carol Demo', 'DEMO-02']);
  await rejectAs('authenticated', carol, insertProfile, [carol, north, southMain, 'Carol Demo', 'DEMO-02']);
  await rejectAs('authenticated', alice, 'update public.profiles set campus_id=$1 where id=$2', [southMain, alice]);
});

test('clients cannot assign roles, write audit rows or change approval fields', async () => {
  await rejectAs('authenticated', alice, "update public.profiles set verification_status='verified' where id=$1", [alice]);
  await rejectAs('authenticated', carol, "insert into public.profiles (id,university_id,campus_id,full_name,student_no,verification_status) values ($1,$2,$3,'Carol Demo','DEMO-02','pending')", [carol, north, northMain]);
  await rejectAs('authenticated', alice, 'delete from public.profiles where id=$1', [alice]);
  await rejectAs('authenticated', alice, "insert into public.staff_assignments (user_id,role) values ($1,'system_admin')", [alice]);
  await rejectAs('authenticated', reviewer, 'update public.staff_assignments set campus_id=$1', [southMain]);
  await rejectAs('authenticated', reviewer, 'select id from public.audit_logs');
  await rejectAs('authenticated', alice, "insert into public.audit_logs (action,target_type) values ('unauthorized','profile')");
  await rejectAs('service_role', null, 'delete from public.audit_logs');
  await asRole('authenticated', reviewer, async () => {
    assert.deepEqual((await db.query('select university_id,campus_id from public.staff_assignments')).rows, [{ university_id: north, campus_id: northMain }]);
    assert.deepEqual((await db.query('select id from public.profiles')).rows, []);
  });
  await asRole('authenticated', alice, async () => {
    assert.deepEqual((await db.query('select id from public.staff_assignments')).rows, []);
  });
});

test('verified roll numbers are unique within one campus, while drafts do not reserve them', async () => {
  const verify = "update public.profiles set verification_status='verified', verified_by=$1, verified_at=now(), verification_valid_until=now()+interval '1 day' where id=$2";
  await assert.rejects(asRole('service_role', null, async () => {
    await db.query(verify, [reviewer, alice]);
    assert.equal((await db.query(verify, [reviewer, bob])).affectedRows, 1);
    await db.query(insertProfile, [carol, north, northMain, 'Carol Demo', ' demo-01 ']);
    await db.query(verify, [reviewer, carol]);
  }), { code: '23505' });
});

test('all five API tables have row level security enabled', async () => {
  const names = ['audit_logs', 'campuses', 'profiles', 'staff_assignments', 'universities'];
  const result = await db.query(`select c.relname, c.relrowsecurity from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relname=any($1::text[]) order by c.relname`, [names]);
  assert.deepEqual(result.rows, names.map((relname) => ({ relname, relrowsecurity: true })));
});
