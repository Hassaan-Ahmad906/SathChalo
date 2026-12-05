import assert from 'node:assert/strict';
import { test } from 'node:test';
import { normalizePrivateIdentity, sealPrivateIdentity, openPrivateIdentity } from '../functions/_shared/private-identity.mjs';

const userId = '00000000-0000-4000-8000-000000000001';
const otherUser = '00000000-0000-4000-8000-000000000002';
const input = {
  cnic: '00000-0000000-0', phone: '0300 0000000', consentAccepted: true, addressConfirmed: true, detailsAccurate: true, studentCardHasBack: true,
  address: { line1: 'Demo Residence', area: 'Demo Area', city: 'Lahore' },
};
const encryptionKey = Buffer.alloc(32, 17);
const config = {
  userId, input, keyVersion: 1,
  encryptionKeyBase64: encryptionKey.toString('base64'),
  digestKeyBase64: Buffer.alloc(32, 23).toString('base64'),
};

test('identity normalization requires consent and accepts canonical Pakistan identifiers', () => {
  const normalized = normalizePrivateIdentity(input);
  assert.equal(normalized.cnic, '0000000000000');
  assert.equal(normalized.phone, '+923000000000');
  assert.throws(() => normalizePrivateIdentity({ ...input, consentAccepted: false }), /consent/);
  assert.throws(() => normalizePrivateIdentity({ ...input, addressConfirmed: false }), /address/);
  assert.throws(() => normalizePrivateIdentity({ ...input, detailsAccurate: false }), /accuracy/);
  assert.throws(() => normalizePrivateIdentity({ ...input, cnic: '00000x0000000x0' }), /CNIC/);
  assert.throws(() => normalizePrivateIdentity({ ...input, phone: '123' }), /mobile number/);
  assert.throws(() => normalizePrivateIdentity({ ...input, address: { ...input.address, line1: 'Bad\nLine' } }), /address/);
});

test('encryption uses random nonces while a keyed digest matches equivalent CNIC inputs', async () => {
  const first = await sealPrivateIdentity(config);
  const second = await sealPrivateIdentity({ ...config, userId: otherUser, input: { ...input, cnic: '0000000000000' } });
  const different = await sealPrivateIdentity({ ...config, input: { ...input, cnic: '0000000000001' } });
  assert.equal(first.cnicDigest.length, 32);
  assert.deepEqual(first.cnicDigest, second.cnicDigest);
  assert.notDeepEqual(first.cnicDigest, different.cnicDigest);
  assert.notDeepEqual(first.sealedIdentity.slice(0, 12), second.sealedIdentity.slice(0, 12));
  assert.ok(first.sealedIdentity.length > 28 && first.sealedIdentity.length <= 8192);
});

test('ciphertext is bound to the authenticated account and the key version', async () => {
  const { sealedIdentity } = await sealPrivateIdentity(config);
  const decryptKey = await crypto.subtle.importKey('raw', encryptionKey, 'AES-GCM', false, ['decrypt']);
  const decrypt = (account, version) => crypto.subtle.decrypt({
    name: 'AES-GCM', iv: sealedIdentity.slice(0, 12),
    additionalData: new TextEncoder().encode(`sathchalo/private-identity/${version}/${account}`),
  }, decryptKey, sealedIdentity.slice(12));
  const payload = JSON.parse(new TextDecoder().decode(await decrypt(userId, 1)));
  assert.equal(payload.address.line1, 'Demo Residence');
  assert.equal(payload.cnic, '0000000000000');
  assert.ok(Number.isFinite(Date.parse(payload.consentAcceptedAt)));
  assert.equal(payload.addressConfirmed, true);
  assert.equal(payload.detailsAccurate, true);
  assert.equal(payload.studentCardHasBack, true);
  await assert.rejects(decrypt(otherUser, 1), { name: 'OperationError' });
  await assert.rejects(decrypt(userId, 2), { name: 'OperationError' });
});

test('invalid and reused secret configuration is rejected', async () => {
  await assert.rejects(sealPrivateIdentity({ ...config, encryptionKeyBase64: 'invalid' }), /misconfigured/);
  await assert.rejects(sealPrivateIdentity({ ...config, digestKeyBase64: config.encryptionKeyBase64 }), /distinct/);
  await assert.rejects(sealPrivateIdentity({ ...config, keyVersion: 0 }), /version/);
});

test('server opening returns normalized identity and rejects changed account, key version, key or ciphertext', async () => {
  const sealed = await sealPrivateIdentity(config);
  const options = { ...config, ...sealed };
  const opened = await openPrivateIdentity(options);
  assert.equal(opened.cnic, '0000000000000');
  assert.equal(opened.phone, '+923000000000');
  assert.equal(opened.studentCardHasBack, true);
  assert.ok(Number.isFinite(Date.parse(opened.consentAcceptedAt)));
  for (const changed of [
    { userId: otherUser }, { keyVersion: 2 },
    { encryptionKeyBase64: Buffer.alloc(32, 42).toString('base64') },
    { sealedIdentity: Uint8Array.from(sealed.sealedIdentity, (byte, index) => index === 15 ? byte ^ 1 : byte) },
  ]) await assert.rejects(openPrivateIdentity({ ...options, ...changed }), { name: 'OperationError' });
});

test('server opening rejects malformed ciphertext configuration before decryption', async () => {
  const sealed = await sealPrivateIdentity(config);
  for (const changed of [
    { userId: 'not-an-account' }, { keyVersion: 0 }, { keyVersion: 32768 },
    { sealedIdentity: new Uint8Array(28) }, { sealedIdentity: new Uint8Array(8193) },
    { sealedIdentity: Array.from(sealed.sealedIdentity) },
  ]) await assert.rejects(openPrivateIdentity({ ...config, ...sealed, ...changed }), /unavailable/);
});
