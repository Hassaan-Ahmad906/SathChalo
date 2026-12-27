import assert from 'node:assert/strict';
import { test } from 'node:test';
import { generateKeyPairSync, verify } from 'node:crypto';
import { createFcmSender } from '../functions/_shared/fcm-sender.mjs';
const pair = generateKeyPairSync('rsa', { modulusLength: 2048 });
const account = { type: 'service_account', project_id: 'synthetic-project', client_email: 'test-sender@synthetic-project.iam.gserviceaccount.com',
  token_uri: 'https://oauth2.googleapis.com/token', private_key: pair.privateKey.export({ type: 'pkcs8', format: 'pem' }) };
const token = 'synthetic_device_token_0000000000000000000001';
const response = (body, status = 200) => new Response(JSON.stringify(body), { status });
const access = () => response({ access_token: 'synthetic_oauth_access_token_000000000000000001', expires_in: 3600, token_type: 'Bearer' });
function fixture(send = () => response({ name: 'projects/synthetic-project/messages/synthetic-id' })) {
  const requests = []; let clock = Date.UTC(2026, 11, 11);
  const sender = createFcmSender({ serviceAccount: account, now: () => clock, fetcher: async (url, init) => {
    assert.equal(init.redirect, 'error'); assert.ok(init.signal); requests.push({ url, init });
    if (url === account.token_uri) return access();
    assert.equal(url, 'https://fcm.googleapis.com/v1/projects/synthetic-project/messages:send'); return send(url, init);
  } });
  return { sender, requests, advance: ms => { clock += ms; } };
}

test('FCM signs a bounded messaging-only assertion and reuses only its server-side access token', async () => {
  const f = fixture(); await f.sender.authorize(); await f.sender.send(token); await f.sender.send(token);
  assert.equal(f.requests.filter(r => r.url === account.token_uri).length, 1);
  const assertion = f.requests[0].init.body.get('assertion'), [header, payload, signature] = assertion.split('.');
  assert.deepEqual(JSON.parse(Buffer.from(header, 'base64url')), { alg: 'RS256', typ: 'JWT' });
  const claims = JSON.parse(Buffer.from(payload, 'base64url'));
  assert.equal(claims.iss, account.client_email); assert.equal(claims.aud, account.token_uri);
  assert.equal(claims.scope, 'https://www.googleapis.com/auth/firebase.messaging'); assert.equal(claims.exp - claims.iat, 3600);
  assert.equal(verify('RSA-SHA256', Buffer.from(header + '.' + payload), pair.publicKey, Buffer.from(signature, 'base64url')), true);
  f.advance(3600000); await f.sender.send(token); assert.equal(f.requests.filter(r => r.url === account.token_uri).length, 2);
});

test('FCM payload contains only a generic refresh hint, bounded expiry and private Android presentation', async () => {
  const f = fixture(); assert.equal(await f.sender.send(token), 'sent');
  const payload = JSON.parse(f.requests[1].init.body);
  assert.deepEqual(payload, { message: { token, notification: { title: 'SathChalo', body: 'You have new activity. Open SathChalo to view it.' }, data: { kind: 'refresh' },
    android: { priority: 'HIGH', ttl: '60s', collapse_key: 'sathchalo-updates', restricted_package_name: 'pk.edu.sathchalo.app', notification: { channel_id: 'activity-v2', tag: 'sathchalo-updates', visibility: 'PRIVATE', sound: 'default', color: '#087F6D', notification_priority: 'PRIORITY_HIGH' } } } });
  await f.sender.send(token, { urgent: true, ttl: 12 });
  assert.equal(JSON.parse(f.requests.at(-1).init.body).message.android.ttl, '12s');
  const call = JSON.parse(f.requests.at(-1).init.body).message;
  assert.equal(call.android.priority, 'HIGH'); assert.equal(call.android.notification.channel_id, 'calls-v2'); assert.equal(call.android.notification.notification_priority, 'PRIORITY_MAX');
  assert.deepEqual(call.data, { kind: 'refresh' }); assert.equal(call.notification.title, 'SathChalo call'); assert.equal(call.android.collapse_key, 'sathchalo-calls');
  assert.equal(JSON.stringify(call).includes('bookingId'), false); assert.equal(JSON.stringify(call).includes('bodyText'), false);
});

test('an explicit 401 refreshes authorization once; ambiguous failures are never resent inside a delivery', async () => {
  let sends = 0; const f = fixture(() => ++sends === 1 ? response({}, 401) : response({ name: 'projects/synthetic-project/messages/retry-id' }));
  assert.equal(await f.sender.send(token), 'sent'); assert.equal(sends, 2); assert.equal(f.requests.filter(r => r.url === account.token_uri).length, 2);
  const uncertain = fixture(() => { throw new Error('PRIVATE PROVIDER DETAIL'); });
  assert.equal(await uncertain.sender.send(token), 'retry'); assert.equal(uncertain.requests.length, 2);
});

test('only the explicit FCM UNREGISTERED detail invalidates a device', async () => {
  const detail = { '@type': 'type.googleapis.com/google.firebase.fcm.v1.FcmError', errorCode: 'UNREGISTERED' };
  assert.equal(await fixture(() => response({ error: { details: [detail] } }, 404)).sender.send(token), 'unregistered');
  for (const [status, body] of [[400, { error: { status: 'INVALID_ARGUMENT' } }], [403, {}], [404, {}], [429, {}], [503, {}]]) {
    assert.equal(await fixture(() => response(body, status)).sender.send(token), 'retry');
  }
});

test('malformed or oversized provider responses fail with fixed results and no response leakage', async () => {
  for (const provider of [() => new Response('PRIVATE PROVIDER DETAIL', { status: 503 }), () => response({ value: 'x'.repeat(70000) }), () => response({ name: 'projects/another-project/messages/id' })]) {
    assert.equal(await fixture(provider).sender.send(token), 'retry');
  }
  const sender = createFcmSender({ serviceAccount: account, fetcher: async () => response({ private: 'PRIVATE PROVIDER DETAIL' }, 403) });
  await assert.rejects(sender.authorize(), { message: 'Push authorization is unavailable.' });
  assert.equal(await sender.send(token), 'retry');
});

test('invalid service accounts cannot choose an OAuth host, project path or malformed signing key', () => {
  for (const change of [{ type: 'user' }, { project_id: '../other' }, { client_email: 'other@other-project.iam.gserviceaccount.com' },
    { token_uri: 'https://invalid.example/token' }, { private_key: 'PRIVATE INVALID KEY' }]) {
    assert.throws(() => createFcmSender({ serviceAccount: { ...account, ...change } }), { message: 'Push authorization is unavailable.' });
  }
});

test('invalid native tokens or unbounded/incorrect urgency options cannot issue provider requests', async () => {
  const f = fixture();
  for (const value of ['', 'short', token + '\n', 'ExpoPushToken[' + token + ']']) await assert.rejects(f.sender.send(value), /Invalid push delivery/);
  for (const options of [{ ttl: 0 }, { ttl: 61 }, { urgent: true, ttl: 60 }, { urgent: 'true', ttl: 10 }]) await assert.rejects(f.sender.send(token, options), /Invalid push delivery/);
  assert.equal(f.requests.length, 0);
});
