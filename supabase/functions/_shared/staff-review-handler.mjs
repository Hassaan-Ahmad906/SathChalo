const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const validUuid = (value) => typeof value === 'string' && uuid.test(value);
const fields = new Set(['operationId', 'requestId', 'decision', 'reasonCode', 'checks', 'cardBackRequired', 'validUntil']);
const checks = ['identity_matches', 'enrollment_confirmed', 'email_checked', 'address_confirmed', 'student_card_current', 'evidence_readable'];
const reasons = new Set(['unreadable_evidence', 'identity_mismatch', 'enrollment_unconfirmed', 'university_email_unconfirmed', 'address_evidence_invalid', 'student_card_expired', 'student_card_back_missing', 'contact_reviewer']);
const bodyLimit = 8192;
export class ReviewError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
const object = (value) => value != null && typeof value === 'object' && !Array.isArray(value);

export async function readReviewJson(request, limit = bodyLimit) {
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type') ?? '')) throw new ReviewError(415, 'Use a JSON review decision.');
  const length = request.headers.get('content-length');
  if (length && (!/^\d+$/.test(length) || Number(length) > limit)) throw new ReviewError(413, 'The review request is too large.');
  if (!request.body) throw new ReviewError(400, 'Complete the review decision.');
  const reader = request.body.getReader(), chunks = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > limit) throw new ReviewError(413, 'The review request is too large.');
      chunks.push(value);
    }
  } finally { await reader.cancel().catch(() => {}); }
  let input;
  try { input = JSON.parse(await new Blob(chunks).text()); } catch { throw new ReviewError(400, 'Complete the review decision.'); }
  return input;
}

async function readDecision(request, now) {
  const input = await readReviewJson(request);
  if (!object(input) || Object.keys(input).some((key) => !fields.has(key)) || !validUuid(input.operationId) || !validUuid(input.requestId)) {
    throw new ReviewError(400, 'Check the review request.');
  }
  if (!['verified', 'rejected'].includes(input.decision) || !object(input.checks)
    || Object.entries(input.checks).some(([key, value]) => !checks.includes(key) || typeof value !== 'boolean')
    || (input.cardBackRequired != null && typeof input.cardBackRequired !== 'boolean')) throw new ReviewError(400, 'Check the review confirmations.');
  if (input.decision === 'verified') {
    if (input.reasonCode != null || checks.some((key) => input.checks[key] !== true) || typeof input.cardBackRequired !== 'boolean'
      || typeof input.validUntil !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/.test(input.validUntil)
      || !Number.isFinite(Date.parse(input.validUntil)) || Date.parse(input.validUntil) <= now
      || new Date(input.validUntil).toISOString().slice(0, 19) !== input.validUntil.slice(0, 19)) throw new ReviewError(400, 'Complete every approval check and choose a future validity date.');
  } else if (!reasons.has(input.reasonCode) || input.validUntil != null) throw new ReviewError(400, 'Choose an actionable rejection reason.');
  return {
    operationId: input.operationId.toLowerCase(), requestId: input.requestId.toLowerCase(), decision: input.decision,
    reasonCode: input.reasonCode ?? null, checks: input.checks, cardBackRequired: input.cardBackRequired ?? null,
    validUntil: input.validUntil == null ? null : new Date(input.validUntil).toISOString(),
  };
}

export async function reviewerContext(admin, bearer, issuer, now) {
  if (!bearer || bearer.length > 8192) throw new ReviewError(401, 'Sign in again to continue.');
  // Online account validation and cryptographic claims validation are both required.
  // Never derive assurance or reviewer identity from request JSON or a decoded JWT.
  const user = await admin.auth.getUser(bearer);
  const account = user.data?.user;
  if (user.error || !validUuid(account?.id) || account.is_anonymous === true || !account.email || !account.email_confirmed_at
    || account.deleted_at || (account.banned_until && Date.parse(account.banned_until) > now)) {
    throw new ReviewError(401, 'Sign in with your confirmed staff account.');
  }
  const verified = await admin.auth.getClaims(bearer);
  const claims = verified.data?.claims;
  const audiences = typeof claims?.aud === 'string' ? [claims.aud] : claims?.aud;
  if (verified.error || !claims || claims.sub !== account.id || claims.iss !== issuer || claims.role !== 'authenticated'
    || !Array.isArray(audiences) || !audiences.includes('authenticated') || claims.is_anonymous === true
    || !Number.isSafeInteger(claims.exp) || claims.exp * 1000 <= now
    || !Number.isSafeInteger(claims.iat) || claims.iat * 1000 > now + 60000
    || (claims.nbf != null && (!Number.isSafeInteger(claims.nbf) || claims.nbf * 1000 > now))
    || !validUuid(claims.session_id)) throw new ReviewError(401, 'Sign in again to continue.');
  const totp = Array.isArray(account.factors) && account.factors.some((factor) => factor.factor_type === 'totp' && factor.status === 'verified');
  // Supabase's documented signed AMR method is "totp", in an object entry.
  const totpSession = Array.isArray(claims.amr) && claims.amr.some((entry) => object(entry) && entry.method === 'totp');
  if (claims.aal !== 'aal2' || !totp || !totpSession) throw new ReviewError(403, 'Complete staff TOTP verification before reviewing applications.');
  return { reviewerId: account.id, expiresAt: claims.exp * 1000 };
}

export async function reviewerIdentity(admin, bearer, issuer, now) {
  return (await reviewerContext(admin, bearer, issuer, now)).reviewerId;
}

/** Decision-only endpoint. The restricted transaction rechecks active campus authority. */
export function createStaffReviewHandler({ admin, issuer, allowedOrigins = /** @type {string[]} */ ([]), now = () => Date.now() }) {
  if (typeof issuer !== 'string' || !issuer.endsWith('/auth/v1')) throw new Error('Configure the staff authentication issuer.');
  return async (request) => {
    const origin = request.headers.get('origin');
    const cors = origin && allowedOrigins.includes(origin) ? { 'access-control-allow-origin': origin, vary: 'Origin' } : {};
    const reply = (status, body) => new Response(JSON.stringify(body), { status, headers: {
      'content-type': 'application/json', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...cors,
    } });
    if (origin && !allowedOrigins.includes(origin)) return reply(403, { error: 'Origin is unavailable.' });
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: {
      ...cors, 'access-control-allow-methods': 'POST', 'access-control-allow-headers': 'authorization, apikey, content-type, x-client-info',
    } });
    if (request.method !== 'POST') return reply(405, { error: 'Use POST to review verification.' });
    try {
      const bearer = request.headers.get('authorization')?.match(/^Bearer ([^\s]+)$/i)?.[1];
      const reviewerId = await reviewerIdentity(admin, bearer, issuer, now());
      const decision = await readDecision(request, now());
      const result = await admin.rpc('review_student_verification', {
        p_operation_id: decision.operationId, p_request_id: decision.requestId,
        p_reviewer_id: reviewerId, p_mfa_verified: true,
        p_decision: decision.decision, p_reason_code: decision.reasonCode, p_checks: decision.checks,
        p_card_back_required: decision.cardBackRequired, p_valid_until: decision.validUntil,
      });
      if (result.error?.code === '42501') throw new ReviewError(403, 'This review is unavailable for your account.');
      if (['22023', '23505'].includes(result.error?.code)) throw new ReviewError(409, 'The application or decision changed. Refresh its status before continuing.');
      if (result.error || result.data !== decision.operationId) throw new Error('Review result unavailable');
      return reply(200, { operationId: result.data, status: decision.decision });
    } catch (error) {
      // No underlying Auth/database exception or personal data is exposed or logged.
      return reply(error instanceof ReviewError ? error.status : 503, {
        error: error instanceof ReviewError ? error.message : 'The review could not be confirmed. Refresh its status before trying again.',
      });
    }
  };
}
