const encoder = new TextEncoder();
function canonical(value) {
  if (Array.isArray(value)) return value.map(canonical);
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value)
    .filter(([, item]) => item !== undefined).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0)
    .map(([key, item]) => [key, canonical(item)]));
  return value;
}
/** Opaque change detector only; never accepted as authorization or a decision token. */
export async function reviewRevision({ value, kind, reviewerId, encryptionKeyBase64, keyVersion }) {
  if (!['student', 'driver'].includes(kind) || typeof reviewerId !== 'string'
    || typeof encryptionKeyBase64 !== 'string' || !/^[A-Za-z0-9+/]{43}=$/.test(encryptionKeyBase64)
    || !Number.isInteger(keyVersion) || keyVersion < 1) throw new Error('Review revision unavailable.');
  const bytes = Uint8Array.from(atob(encryptionKeyBase64), character => character.charCodeAt(0));
  // Derive a distinct key. Do not reuse the AES key directly for HMAC or expose a
  // guessable unkeyed digest of private identity/licence information.
  const material = await crypto.subtle.importKey('raw', bytes, 'HKDF', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: encoder.encode('sathchalo/review-revision/v1'),
    info: encoder.encode(`${kind}/${keyVersion}`) }, material, { name: 'HMAC', hash: 'SHA-256', length: 256 }, false, ['sign']);
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(JSON.stringify(canonical({ reviewerId, value }))));
  return Array.from(new Uint8Array(signature), byte => byte.toString(16).padStart(2, '0')).join('');
}
