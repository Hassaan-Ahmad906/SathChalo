const encoder = new TextEncoder();
const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const consentVersion = 'sathchalo-driver-verification-v4';
function clean(value, maximum) {
  // deno-lint-ignore no-control-regex -- Private fields must not contain control characters.
  if (typeof value !== 'string' || /[\x00-\x1f\x7f]/.test(value)) throw new TypeError('Check your private driver details.');
  const text = value.trim();
  if (text.length < 2 || text.length > maximum) throw new TypeError('Check your private driver details.');
  return text;
}
/** Format and declarations only: never proof of a genuine licence or vehicle. */
export function normalizeDriverDetails(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input) || input.consentAccepted !== true
    || input.detailsAccurate !== true || input.licenceBelongsToMe !== true || input.vehicleUseAuthorized !== true) throw new TypeError('Confirm driver evidence accuracy, authorization and consent.');
  const expiry = input.expiresOn;
  if (typeof expiry !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(expiry)) throw new TypeError('Check your licence expiry date.');
  const parsed = new Date(`${expiry}T00:00:00Z`);
  if (!Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0,10) !== expiry) throw new TypeError('Check your licence expiry date.');
  return { licenceNumber: clean(input.licenceNumber,80), licenceClass: clean(input.licenceClass,80), expiresOn: expiry,
    plate: clean(input.plate,32), ...(input.registeredOwner == null ? {} : { registeredOwner: clean(input.registeredOwner,120) }), consentVersion,
    detailsAccurate:true, licenceBelongsToMe:true, vehicleUseAuthorized:true };
}
function context({ userId, vehicleId, requestId, keyVersion }) {
  if (![userId,vehicleId,requestId].every((value)=>typeof value==='string' && uuid.test(value))
    || !Number.isInteger(keyVersion) || keyVersion<1 || keyVersion>32767) throw new Error('Driver evidence context is unavailable.');
  return encoder.encode(`sathchalo/driver-details/${keyVersion}/${userId.toLowerCase()}/${vehicleId.toLowerCase()}/${requestId.toLowerCase()}`);
}
async function key(value,usage) {
  if (typeof value !== 'string' || !/^[A-Za-z0-9+/]{43}=$/.test(value)) throw new Error('Driver identity service is unavailable.');
  const bytes=Uint8Array.from(atob(value),(character)=>character.charCodeAt(0));
  return await crypto.subtle.importKey('raw',bytes,'AES-GCM',false,[usage]);
}
/** Server-only. Use the existing server encryption key with a distinct, bound domain. */
export async function sealDriverDetails({ input,encryptionKeyBase64,...binding }) {
  const aad=context(binding), normalized=normalizeDriverDetails(input);
  const nonce=crypto.getRandomValues(new Uint8Array(12));
  const payload=encoder.encode(JSON.stringify({...normalized,consentAcceptedAt:new Date().toISOString()}));
  const encrypted=await crypto.subtle.encrypt({name:'AES-GCM',iv:nonce,additionalData:aad},await key(encryptionKeyBase64,'encrypt'),payload);
  const sealedDetails=new Uint8Array(12+encrypted.byteLength);sealedDetails.set(nonce);sealedDetails.set(new Uint8Array(encrypted),12);
  return {sealedDetails,keyVersion:binding.keyVersion};
}
/** Invoke only after independent current staff MFA/campus/application authorization. */
export async function openDriverDetails({ sealedDetails,encryptionKeyBase64,...binding }) {
  const aad=context(binding);
  if (!(sealedDetails instanceof Uint8Array) || sealedDetails.length<29 || sealedDetails.length>8192) throw new Error('Driver evidence is unavailable.');
  const plaintext=await crypto.subtle.decrypt({name:'AES-GCM',iv:sealedDetails.subarray(0,12),additionalData:aad},await key(encryptionKeyBase64,'decrypt'),sealedDetails.subarray(12));
  const payload=JSON.parse(new TextDecoder().decode(plaintext));
  if (payload.consentVersion!==consentVersion || typeof payload.consentAcceptedAt!=='string' || !Number.isFinite(Date.parse(payload.consentAcceptedAt))) throw new Error('Driver evidence is unavailable.');
  return {...normalizeDriverDetails({...payload,consentAccepted:true}),consentAcceptedAt:payload.consentAcceptedAt};
}
