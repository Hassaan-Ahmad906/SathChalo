import { openPrivateIdentity } from './private-identity.mjs';
import { reviewRevision } from './review-revision.mjs';
import { ReviewError, reviewerContext } from './staff-review-handler.mjs';
const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const validUuid = (value) => typeof value === 'string' && uuid.test(value);
const kinds = ['cnic_front','cnic_back','student_card_front','student_card_back','address_proof'];
const text = (value, max = 300) => { if (typeof value !== 'string' || value.length > max) throw new Error('Invalid staff view result'); return value; };
const date = (value) => { text(value, 40); if (!Number.isFinite(Date.parse(value))) throw new Error('Invalid staff view date'); return value; };
async function inputFor(request) {
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type') ?? '')) throw new ReviewError(415, 'Use a JSON review request.');
  const length = request.headers.get('content-length');
  if (length && (!/^\d+$/.test(length) || Number(length) > 4096)) throw new ReviewError(413, 'The review request is too large.');
  if (!request.body) throw new ReviewError(400, 'Choose a review operation.');
  const reader = request.body.getReader(), chunks = []; let size = 0;
  try { while (true) { const { done, value } = await reader.read(); if (done) break; size += value.length; if (size > 4096) throw new ReviewError(413, 'The review request is too large.'); chunks.push(value); } }
  finally { await reader.cancel().catch(() => {}); }
  let input;
  try { input = JSON.parse(await new Blob(chunks).text()); } catch { throw new ReviewError(400, 'Check the review request.'); }
  if (!input || typeof input !== 'object' || Array.isArray(input) || !['queue','application','document'].includes(input.operation)) throw new ReviewError(400, 'Choose a review operation.');
  const allowed = input.operation === 'queue' ? ['operation'] : input.operation === 'application' ? ['operation','requestId'] : ['operation','requestId','kind'];
  if (Object.keys(input).some((key) => !allowed.includes(key)) || (input.operation !== 'queue' && !validUuid(input.requestId))
    || (input.operation === 'document' && !kinds.includes(input.kind))) throw new ReviewError(400, 'Check the review request.');
  return { operation: input.operation, requestId: input.requestId?.toLowerCase(), kind: input.kind };
}
function summary(row) {
  if (!validUuid(row?.requestId)) throw new Error('Invalid staff view result');
  return { requestId: row.requestId, fullName: text(row.fullName,120), studentNo: text(row.studentNo,64),
    campusName: text(row.campusName), universityName: text(row.universityName), submittedAt: date(row.submittedAt) };
}
export function createStaffViewerHandler({ admin, issuer, secrets, allowedOrigins = /** @type {string[]} */ ([]), now = () => Date.now() }) {
  return async (request) => {
    const origin = request.headers.get('origin');
    const cors = origin && allowedOrigins.includes(origin) ? { 'access-control-allow-origin': origin, 'access-control-expose-headers':'date, x-preview-expires-at', vary: 'Origin' } : {};
    const headers = { 'cache-control':'no-store, private', pragma:'no-cache', 'x-content-type-options':'nosniff', ...cors };
    const reply = (status, body) => new Response(JSON.stringify(body), { status, headers: { ...headers, 'content-type':'application/json' } });
    if (origin && !allowedOrigins.includes(origin)) return reply(403, { error:'Origin is unavailable.' });
    if (request.method === 'OPTIONS') return new Response(null, { status:204, headers:{ ...cors,'access-control-allow-methods':'POST','access-control-allow-headers':'authorization, apikey, content-type, x-client-info' } });
    if (request.method !== 'POST') return reply(405, { error:'Use POST to access staff verification.' });
    try {
      const bearer = request.headers.get('authorization')?.match(/^Bearer ([^\s]+)$/i)?.[1];
      const context = await reviewerContext(admin,bearer,issuer,now());
      const input = await inputFor(request);
      const args = { p_reviewer_id:context.reviewerId,p_mfa_verified:true };
      const name = input.operation === 'queue' ? 'get_student_review_queue' : input.operation === 'application' ? 'open_student_review' : 'open_student_review_document';
      const result = await admin.rpc(name,{ ...args,...(input.requestId ? { p_request_id:input.requestId } : {}),...(input.kind ? { p_kind:input.kind } : {}) });
      if (result.error) throw new Error('Staff view unavailable');
      const data = result.data;
      if (data?.allowed !== true) throw new ReviewError(403,'This review is unavailable for your account.');
      const expiresAt = Math.min(context.expiresAt,now()+30000);
      if (expiresAt <= now()) throw new ReviewError(401,'Sign in again to continue.');
      if (input.operation === 'queue') {
        if (!Array.isArray(data.items) || data.items.length > 50) throw new Error('Invalid queue result');
        return reply(200,{ items:data.items.map(summary),expiresAt });
      }
      if (input.operation === 'application') {
        if (data.requestId !== input.requestId || !validUuid(data.studentId) || data.keyVersion !== secrets.keyVersion
          || typeof data.sealedIdentity !== 'string' || !/^(?:[0-9a-f]{2}){29,8192}$/i.test(data.sealedIdentity)
          || !Array.isArray(data.documentKinds) || data.documentKinds.some((kind) => !kinds.includes(kind))) throw new Error('Invalid application result');
        const bytes = Uint8Array.from(data.sealedIdentity.match(/../g),(hex)=>parseInt(hex,16));
        const identity = await openPrivateIdentity({ userId:data.studentId,sealedIdentity:bytes,encryptionKeyBase64:secrets.encryptionKeyBase64,keyVersion:data.keyVersion });
        if (now() >= context.expiresAt) throw new ReviewError(401,'Sign in again to continue.');
        if (now() >= expiresAt) throw new ReviewError(410,'This preview expired. Refresh the application.');
        const application = { ...summary(data),email:text(data.email,320),identity,documentKinds:[...data.documentKinds].sort() };
        const reviewVersion = await reviewRevision({ value:application,kind:'student',reviewerId:context.reviewerId,...secrets });
        if (now() >= expiresAt) throw new ReviewError(410,'This preview expired. Refresh the application.');
        return reply(200,{ ...application,reviewVersion,decisionOperationId:crypto.randomUUID(),expiresAt });
      }
      const extension = data.mimeType === 'image/jpeg' ? 'jpg' : data.mimeType === 'image/png' ? 'png' : null;
      const path = `${input.requestId}/${input.kind}.${extension}`;
      if (!extension || data.path !== path || data.kind !== input.kind || !Number.isSafeInteger(data.size) || data.size < 1 || data.size > 500000) throw new Error('Invalid evidence metadata');
      const downloaded = await admin.storage.from('verification-evidence').download(path);
      if (downloaded.error || !downloaded.data) throw new ReviewError(410,'This evidence preview is unavailable. Refresh the application.');
      const image = downloaded.data;
      if (now() >= context.expiresAt) throw new ReviewError(401,'Sign in again to continue.');
      if (now() >= expiresAt) throw new ReviewError(410,'This preview expired. Refresh the application.');
      if (image.size !== data.size || image.size > 500000) throw new Error('Evidence response unavailable');
      return new Response(image,{ headers:{ ...headers,'content-type':data.mimeType,'content-disposition':`inline; filename="verification.${extension}"`,
        'content-security-policy':"default-src 'none'; frame-ancestors 'none'",'x-preview-expires-at':String(expiresAt) } });
    } catch (error) {
      return reply(error instanceof ReviewError ? error.status : 503,{ error:error instanceof ReviewError ? error.message : 'Private review could not be loaded. Please try again.' });
    }
  };
}
