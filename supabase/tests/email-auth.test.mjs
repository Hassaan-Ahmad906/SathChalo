import assert from 'node:assert/strict';
import { before, after, test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';
import { schemaSQL, id } from './booking-fixture.mjs';
import { readFileSync } from 'node:fs';
const db = new PGlite(), who = id(950), email = 'student@synthetic.edu.pk';
before(async () => { await db.exec(await schemaSQL()); await db.exec('alter table auth.users add column email_confirmed_at timestamptz'); });
after(() => db.close());
test('review-only activation script is narrow, audited and idempotent in an isolated database',async()=>{
  const sql=readFileSync('supabase/setup/enable-email-signup-approved.sql','utf8');
  await db.exec(sql);await db.exec(sql);
  assert.equal((await db.query('select public.get_email_sign_up_setup() r')).rows[0].r.enabled,true);
  assert.equal((await db.query("select count(*)::int n from public.audit_logs where action='auth.email_registration.enabled'")).rows[0].n,1);
  assert.equal((await db.query('select count(*)::int n from public.staff_assignments')).rows[0].n,0);
  await db.exec('update sathchalo_private.email_auth_control set enabled=false');
});
async function hook(name, event, role = 'supabase_auth_admin') {
  await db.exec('savepoint hook');
  try { await db.exec('set local role ' + role); const result = (await db.query('select public.' + name + '($1::jsonb) result', [JSON.stringify(event)])).rows[0].result;
    await db.exec('reset role;release savepoint hook'); return result;
  } catch (e) { await db.exec('rollback to savepoint hook;release savepoint hook'); throw e; }
}
const event = (address = email, provider = 'email', userId = who) => ({ user: { id: userId, email: address, app_metadata: { provider }, user_metadata: { role: 'system_admin', email_verified: true } } });
test('email admission stays disabled until trusted SMTP activation; no client can change it', async () => {
  await db.exec('begin'); try {
    assert.equal((await hook('before_university_google_user_created', event())).error.http_code, 403);
    for (const role of ['anon', 'authenticated', 'service_role']) {
      await assert.rejects(hook('before_university_google_user_created', event(), role), { code: '42501' });
    }
  } finally { await db.exec('rollback'); }
});
test('enabled email admission rejects suffix tricks and shares capacity/reservations with Google', async () => {
  await db.exec('begin;update sathchalo_private.email_auth_control set enabled=true'); try {
    for (const address of ['a@gmail.com', 'a@fakeedu.pk', 'a@uni.edu.pk.evil.test', 'a@edu.pk', 'a..b@uni.edu.pk'])
      assert.equal((await hook('before_university_google_user_created', event(address))).error.http_code, 403);
    assert.deepEqual(await hook('before_university_google_user_created', event()), {});
    assert.deepEqual(await hook('before_university_google_user_created', event()), {});
    assert.equal((await db.query('select count(*)::int n from sathchalo_private.google_signup_reservations')).rows[0].n, 1);
    for (let n = 1000; n < 1029; n++) await db.query("insert into sathchalo_private.google_signup_reservations values($1,now()+interval '10 minutes')", [id(n)]);
    assert.equal((await hook('before_university_google_user_created', event(email, 'email', id(999)))).error.http_code, 403);
    assert.equal((await db.query('select count(*)::int n from public.profiles')).rows[0].n, 0);
  } finally { await db.exec('rollback'); }
});
test('new email tokens require trusted confirmation and matching university address on login and refresh', async () => {
  await db.exec('begin'); try {
    await db.query('insert into auth.users(id,email) values($1,$2)', [who, email]);
    await db.query('insert into sathchalo_private.email_signup_admissions(user_id) values($1)', [who]);
    const claims = { sub: who, email, role: 'authenticated', aal: 'aal2', app_metadata: { provider: 'email' }, amr: [{ method: 'password' }, { method: 'totp' }] };
    const token = { user_id: who, authentication_method: 'password', claims };
    assert.equal((await hook('university_google_access_token', token)).error.http_code, 403);
    await db.query('update auth.users set email_confirmed_at=now() where id=$1', [who]);
    assert.deepEqual(await hook('university_google_access_token', token), { claims });
    for (const address of ['personal@gmail.com', 'different@synthetic.edu.pk']) assert.equal((await hook('university_google_access_token', { ...token, claims: { ...claims, email: address } })).error.http_code, 403);
    await db.query('update auth.users set email=$1 where id=$2', ['personal@gmail.com', who]);
    assert.equal((await hook('university_google_access_token', { ...token, authentication_method: 'token_refresh' })).error.http_code, 403);
  } finally { await db.exec('rollback'); }
});
