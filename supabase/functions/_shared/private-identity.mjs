const textEncoder = new TextEncoder();
const cnicFormat = /^(?:[0-9]{13}|[0-9]{5}-[0-9]{7}-[0-9])$/;
const uuidFormat = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

function addressText(value, maxLength, optional = false) {
  if (optional && (value == null || value === '')) return undefined;
  // deno-lint-ignore no-control-regex -- Deliberately reject control characters in an address.
  if (typeof value !== 'string' || /[\x00-\x1f\x7f]/.test(value)) throw new TypeError('Enter a valid residential address.');
  const clean = value.trim();
  if (clean.length < 2 || clean.length > maxLength) throw new TypeError('Enter a valid residential address.');
  return clean;
}

export function normalizePrivateIdentity(input) {
  if (input == null || typeof input !== 'object' || input.consentAccepted !== true) {
    throw new TypeError('Accept the verification consent to continue.');
  }
  if (input.addressConfirmed !== true || input.detailsAccurate !== true) {
    throw new TypeError('Confirm your current address and the accuracy of your details.');
  }
  const cnic = typeof input.cnic === 'string' ? input.cnic.trim() : '';
  if (!cnicFormat.test(cnic)) throw new TypeError('Enter a valid 13-digit CNIC number.');

  const phone = typeof input.phone === 'string' ? input.phone.trim().replace(/[- ]/g, '') : '';
  if (!/^(?:\+92|0)3[0-9]{9}$/.test(phone)) throw new TypeError('Enter a valid Pakistan mobile number.');
  const address = input.address;
  if (address == null || typeof address !== 'object' || Array.isArray(address)) {
    throw new TypeError('Enter a valid residential address.');
  }
  return {
    cnic: cnic.replaceAll('-', ''),
    phone: phone.startsWith('0') ? `+92${phone.slice(1)}` : phone,
    address: {
      line1: addressText(address.line1, 180),
      line2: addressText(address.line2, 120, true),
      area: addressText(address.area, 100),
      city: addressText(address.city, 100),
      postalCode: addressText(address.postalCode, 20, true),
    },
    consentVersion: 'sathchalo-verification-v4',
    addressConfirmed: true,
    detailsAccurate: true,
    studentCardHasBack: typeof input.studentCardHasBack === 'boolean' ? input.studentCardHasBack : undefined,
  };
}

function readKey(value) {
  // A 32-byte key encodes to 43 base64 characters followed by one padding character.
  if (typeof value !== 'string' || !/^[A-Za-z0-9+/]{43}=$/.test(value)) {
    throw new Error('Identity service keys are misconfigured.');
  }
  return Uint8Array.from(atob(value), (character) => character.charCodeAt(0));
}

/** Server only. Obtain both distinct keys from the server's secret manager. */
export async function sealPrivateIdentity({ userId, input, encryptionKeyBase64, digestKeyBase64, keyVersion }) {
  if (typeof userId !== 'string' || !uuidFormat.test(userId)) throw new TypeError('Invalid authenticated account.');
  if (!Number.isInteger(keyVersion) || keyVersion < 1 || keyVersion > 32767) throw new Error('Invalid identity key version.');

  const identity = normalizePrivateIdentity(input);
  const encryptionBytes = readKey(encryptionKeyBase64);
  const digestBytes = readKey(digestKeyBase64);
  if (encryptionBytes.every((value, index) => value === digestBytes[index])) {
    throw new Error('Identity encryption and digest keys must be distinct.');
  }

  const [encryptionKey, digestKey] = await Promise.all([
    crypto.subtle.importKey('raw', encryptionBytes, 'AES-GCM', false, ['encrypt']),
    crypto.subtle.importKey('raw', digestBytes, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']),
  ]);
  const nonce = crypto.getRandomValues(new Uint8Array(12));
  const boundAccount = textEncoder.encode(`sathchalo/private-identity/${keyVersion}/${userId.toLowerCase()}`);
  const payload = textEncoder.encode(JSON.stringify({ ...identity, consentAcceptedAt: new Date().toISOString() }));
  const [encrypted, digest] = await Promise.all([
    crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce, additionalData: boundAccount }, encryptionKey, payload),
    crypto.subtle.sign('HMAC', digestKey, textEncoder.encode(`sathchalo/cnic/v1/${identity.cnic}`)),
  ]);

  const sealedIdentity = new Uint8Array(nonce.length + encrypted.byteLength);
  sealedIdentity.set(nonce);
  sealedIdentity.set(new Uint8Array(encrypted), nonce.length);
  return { sealedIdentity, cnicDigest: new Uint8Array(digest), keyVersion };
}

/** Server only, after current reviewer authorization. Never send the key/ciphertext to the app. */
export async function openPrivateIdentity({ userId, sealedIdentity, encryptionKeyBase64, keyVersion }) {
  if (typeof userId !== 'string' || !uuidFormat.test(userId) || !Number.isInteger(keyVersion) || keyVersion < 1 || keyVersion > 32767
    || !(sealedIdentity instanceof Uint8Array) || sealedIdentity.length < 29 || sealedIdentity.length > 8192) throw new Error('Private identity is unavailable.');
  const key = await crypto.subtle.importKey('raw', readKey(encryptionKeyBase64), 'AES-GCM', false, ['decrypt']);
  const aad = textEncoder.encode(`sathchalo/private-identity/${keyVersion}/${userId.toLowerCase()}`);
  const plaintext = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: sealedIdentity.subarray(0, 12), additionalData: aad }, key, sealedIdentity.subarray(12));
  const payload = JSON.parse(new TextDecoder().decode(plaintext));
  if (payload.consentVersion !== 'sathchalo-verification-v4' || typeof payload.consentAcceptedAt !== 'string' || !Number.isFinite(Date.parse(payload.consentAcceptedAt))) throw new Error('Private identity is unavailable.');
  const normalized = normalizePrivateIdentity({ ...payload, consentAccepted: true });
  return { ...normalized, consentAcceptedAt: payload.consentAcceptedAt };
}
