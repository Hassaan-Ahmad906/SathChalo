import { sealPrivateIdentity } from './private-identity.mjs';
import { validateEvidenceImage } from './evidence-image.mjs';

const BODY_LIMIT = 2600000;
const required = ['cnic_front', 'cnic_back', 'student_card_front', 'address_proof'];
const allowed = new Set(['identity', 'studentCardHasBack', ...required, 'student_card_back']);
const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const hex = (bytes) => `\\x${Array.from(bytes, (v) => v.toString(16).padStart(2, '0')).join('')}`;
class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
async function boundedForm(request) {
  if (!request.headers.get('content-type')?.startsWith('multipart/form-data;')) throw new HttpError(415, 'Use a photo upload form.');
  const length = request.headers.get('content-length');
  if (length && (!/^\d+$/.test(length) || Number(length) > BODY_LIMIT)) throw new HttpError(413, 'The upload is too large.');
  if (!request.body) throw new HttpError(400, 'Add the required documents.');
  const reader = request.body.getReader(), parts = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > BODY_LIMIT) throw new HttpError(413, 'The upload is too large.');
      parts.push(value);
    }
  } finally { await reader.cancel().catch(() => {}); }
  try { return await new Response(new Blob(parts), { headers: { 'content-type': request.headers.get('content-type') } }).formData(); }
  catch { throw new HttpError(400, 'The upload form is invalid.'); }
}

/** Server only. Dependencies are injected to test the same handler under Node. */
export function createVerificationHandler({ admin, jpeg, secrets, allowedOrigins = /** @type {string[]} */ ([]), reportFailure = (_failure) => {} }) {
  return async function handle(request) {
    const origin = request.headers.get('origin');
    const cors = origin && allowedOrigins.includes(origin) ? { 'access-control-allow-origin': origin, vary: 'Origin' } : {};
    const reply = (status, body) => new Response(JSON.stringify(body), {
      status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...cors },
    });
    if (origin && !allowedOrigins.includes(origin)) return reply(403, { error: 'Origin is unavailable.' });
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: {
      ...cors, 'access-control-allow-methods': 'POST', 'access-control-allow-headers': 'authorization, apikey, content-type, x-client-info',
    } });
    if (request.method !== 'POST') return reply(405, { error: 'Use POST to submit verification.' });
    let userId, requestId;
    let stage = 'auth';
    const paths = [];
    try {
      const bearer = request.headers.get('authorization')?.match(/^Bearer ([^\s]+)$/i)?.[1];
      if (!bearer || bearer.length > 8192) throw new HttpError(401, 'Sign in again to continue.');
      const auth = await admin.auth.getUser(bearer);
      const account = auth.data?.user;
      userId = account?.id;
      if (auth.error || !uuid.test(userId ?? '') || account.is_anonymous === true || !account.email || !account.email_confirmed_at) {
        throw new HttpError(401, 'Sign in with your confirmed account to continue.');
      }
      stage = 'form';
      const form = await boundedForm(request);
      for (const key of form.keys()) {
        if (!allowed.has(key) || form.getAll(key).length !== 1) throw new HttpError(400, 'The upload form is invalid.');
      }
      const rawIdentity = form.get('identity');
      if (typeof rawIdentity !== 'string' || rawIdentity.length > 4096) throw new HttpError(400, 'Check your verification details.');
      let identity;
      try { identity = JSON.parse(rawIdentity); } catch { throw new HttpError(400, 'Check your verification details.'); }
      if (!['true', 'false'].includes(form.get('studentCardHasBack'))) throw new HttpError(400, 'Confirm whether your student card has a reverse side.');
      const kinds = [...required];
      if (form.get('studentCardHasBack') === 'true' || form.has('student_card_back')) kinds.push('student_card_back');
      for (const kind of kinds) {
        const file = form.get(kind);
        if (!file || typeof file === 'string' || file.size < 1 || file.size > 500000 || !['image/jpeg', 'image/png'].includes(file.type)) {
          throw new HttpError(400, 'Add each required JPEG or PNG photo, at most 500 KB each.');
        }
      }
      // Validation errors may be shown to the applicant; configuration failures may not.
      stage = 'identity';
      let sealed;
      try { sealed = await sealPrivateIdentity({ userId, input: { ...identity, studentCardHasBack: form.get('studentCardHasBack') === 'true' }, ...secrets }); }
      catch (error) { if (error instanceof TypeError) throw new HttpError(400, error.message); throw error; }
      stage = 'admission';
      const admission = await admin.rpc('begin_student_verification_upload', { p_user_id: userId });
      if (admission.error) throw new HttpError(admission.error.code === 'P0001' ? 429 : 409, 'Verification is unavailable. Check your profile or try again later.');
      requestId = admission.data;
      if (!uuid.test(requestId ?? '')) { requestId = undefined; throw new Error('Invalid admission response'); }
      for (const kind of kinds) {
        stage = 'image';
        const file = form.get(kind);
        let image;
        try { image = await validateEvidenceImage(new Uint8Array(await file.arrayBuffer()), file.type, jpeg); }
        catch (error) { if (error instanceof TypeError) throw new HttpError(400, error.message); throw error; }
        const path = `${requestId}/${kind}.${image.extension}`;
        // Include the path before awaiting: an upload may succeed despite a lost response.
        paths.push(path);
        stage = 'storage';
        const uploaded = await admin.storage.from('verification-evidence').upload(path, image.bytes, { contentType: image.mime, upsert: false, cacheControl: '0' });
        if (uploaded.error) throw new Error('Storage upload failed');
      }
      stage = 'submission';
      const submitted = await admin.rpc('submit_student_verification', {
        p_request_id: requestId, p_user_id: userId, p_sealed_identity: hex(sealed.sealedIdentity),
        p_cnic_digest: hex(sealed.cnicDigest), p_key_version: sealed.keyVersion,
      });
      if (submitted.error || submitted.data !== requestId) throw new Error('Submission failed');
      return reply(201, { requestId, status: 'pending' });
    } catch (error) {
      if (requestId && userId) {
        try {
          const aborted = await admin.rpc('abort_student_verification_upload', { p_request_id: requestId, p_user_id: userId });
          if (!aborted.error && aborted.data === true && paths.length) {
            await admin.storage.from('verification-evidence').remove(paths);
          }
        } catch { /* Uncertain state: retain for reconciliation; never log identity or keys. */ }
      }
      const status = error instanceof HttpError ? error.status : 503;
      if (status >= 500) {
        // Fixed stage/status only: never forward the exception, account, form or paths.
        try { reportFailure({ stage, status }); } catch { /* Diagnostics cannot change cleanup or the response. */ }
      }
      return reply(status, {
        error: error instanceof HttpError ? error.message : 'Submission could not be confirmed. Check your verification status before trying again.',
      });
    }
  };
}
