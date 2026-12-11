import assert from 'node:assert/strict';
import { before, after, test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';
import { schemaSQL, fixtureSQL, ids as t, id } from './booking-fixture.mjs';
const db = new PGlite(); before(async () => db.exec(await schemaSQL())); after(() => db.close());
const token = n => 'synthetic_fcm_device_token_' + String(n).padStart(16, '0');
async function api(user, sql, args = [], role = 'authenticated') {
  await db.exec('savepoint operation');
  try {
    await db.exec('set local role ' + role);
    await db.query("select set_config('request.jwt.claim.sub',$1,true)", [user ?? '']);
    const result = (await db.query(sql, args)).rows[0]?.result;
    await db.exec('reset role;release savepoint operation'); return result;
  } catch (error) { await db.exec('rollback to savepoint operation;release savepoint operation'); throw error; }
}
async function fixture(run) {
  await db.exec('begin');
  try { await db.exec(fixtureSQL()); await db.exec('update sathchalo_private.push_control set enabled=true'); await run(); }
  finally { await db.exec('rollback'); }
}
const setup = (user = t.alice, installation = id(601)) => api(user, 'select public.get_push_setup($1) result', [installation]);
const register = (user = t.alice, installation = id(601), value = token(1)) => api(user, 'select public.register_push_device($1,$2) result', [installation, value]);
const unregister = (user = t.alice, installation = id(601)) => api(user, 'select public.unregister_push_device($1) result', [installation]);

test('push registry is disabled until operator setup and returns only safe booleans', () => fixture(async () => {
  assert.deepEqual(await setup(), { available: true, registered: false });
  await db.exec('update sathchalo_private.push_control set enabled=false');
  assert.deepEqual(await setup(), { available: false, registered: false });
  await assert.rejects(register(), { code: '55000' });
}));

test('registration is exact-repeat safe, stores only a proof hash and exposes no token', () => fixture(async () => {
  assert.deepEqual(await register(), { registered: true });
  const first = (await db.query('select * from sathchalo_private.push_devices')).rows[0];
  assert.equal(first.installation_hash.length, 32); assert.notEqual(Buffer.from(first.installation_hash).toString('hex'), id(601));
  assert.deepEqual(await register(), { registered: true });
  const second = (await db.query('select * from sathchalo_private.push_devices')).rows[0];
  assert.equal(first.id, second.id); assert.deepEqual(first.updated_at, second.updated_at);
  assert.deepEqual(await setup(), { available: true, registered: true });
  assert.deepEqual(await setup(t.bob), { available: true, registered: false });
}));

test('only the same installation proof transfers accounts; delayed old logout cannot undo it', () => fixture(async () => {
  await register(); await assert.rejects(register(t.bob, id(602)), { code: '42501' });
  await register(t.bob);
  assert.deepEqual(await setup(), { available: true, registered: false });
  assert.deepEqual(await setup(t.bob), { available: true, registered: true });
  await unregister(t.alice); assert.equal((await setup(t.bob)).registered, true);
  await unregister(t.bob); assert.equal((await setup(t.bob)).registered, false);
  assert.equal((await db.query('select token from sathchalo_private.push_devices')).rows[0].token, null);
}));

test('token rotation and expired registration renew atomically without another device row', () => fixture(async () => {
  await register(); await register(t.alice, id(601), token(2));
  assert.equal((await db.query('select token from sathchalo_private.push_devices')).rows[0].token, token(2));
  await db.exec("update sathchalo_private.push_devices set updated_at=clock_timestamp()-interval '8 days',expires_at=clock_timestamp()-interval '1 day'");
  assert.equal((await setup()).registered, false); await register(t.alice, id(601), token(2));
  assert.equal((await setup()).registered, true); assert.equal((await db.query('select count(*) n from sathchalo_private.push_devices')).rows[0].n, 1);
}));

test('unapproved or revoked students cannot register but can always opt out', () => fixture(async () => {
  await assert.rejects(register(t.pending), { code: '42501' }); await register();
  await db.query("update public.profiles set verification_status='suspended' where id=$1", [t.alice]);
  assert.deepEqual(await setup(), { available: false, registered: false }); await assert.rejects(register(), { code: '42501' });
  assert.deepEqual(await unregister(), { registered: false });
}));

test('all direct token/control reads and anonymous or service-role app RPCs are denied', () => fixture(async () => {
  for (const role of ['anon', 'authenticated', 'service_role']) {
    for (const table of ['push_devices', 'push_control']) await assert.rejects(api(t.alice, 'select count(*) result from sathchalo_private.' + table, [], role), { code: '42501' });
    if (role !== 'authenticated') {
      for (const [sql, args] of [['select public.get_push_setup($1) result', [id(601)]],
        ['select public.register_push_device($1,$2) result', [id(601), token(1)]],
        ['select public.unregister_push_device($1) result', [id(601)]]]) await assert.rejects(api(t.alice, sql, args, role), { code: '42501' });
    }
  }
}));

test('device and retained-installation caps bound the academic pilot', () => fixture(async () => {
  await register(); await register(t.alice, id(602), token(2));
  await assert.rejects(register(t.alice, id(603), token(3)), { code: '54000' });
  await unregister(t.alice, id(602)); await register(t.alice, id(603), token(3)); await unregister(t.alice, id(603));
  await register(t.alice, id(604), token(4)); await unregister(t.alice, id(604));
  await assert.rejects(register(t.alice, id(605), token(5)), { code: '54000' });
  await register(t.alice, id(602), token(2)); assert.equal((await setup(t.alice, id(602))).registered, true);
}));

test('invalid installation proofs and whitespace/oversized/Expo-style tokens are rejected', () => fixture(async () => {
  for (const proof of [null, '00000000-0000-0000-0000-000000000000']) await assert.rejects(register(t.alice, proof), { code: '22023' });
  for (const value of [null, '', 'short', 'x'.repeat(4097), token(1) + '\n', 'ExponentPushToken[' + token(1) + ']']) await assert.rejects(register(t.alice, id(601), value), { code: '22023' });
  await assert.rejects(api(null, 'select public.get_push_setup() result'), { code: '42501' });
}));
