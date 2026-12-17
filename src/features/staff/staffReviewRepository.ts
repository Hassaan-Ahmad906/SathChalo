import type { SupabaseClient } from '@supabase/supabase-js';
import { readPublicSupabaseConfig } from '@/lib/supabase/config';
import { privateImageDataUri } from '@/lib/privacy/imageDataUri';
import { normalizePreviewLease } from '@/lib/privacy/previewLease';
import { type EvidenceKind, evidenceLabels } from '@/features/verification/evidenceTypes';

export type ReviewSummary = { requestId: string; fullName: string; studentNo: string; campusName: string; universityName: string; submittedAt: string };
export type ReviewIdentity = { cnic: string; phone: string; address: { line1: string; line2?: string; area: string; city: string; postalCode?: string }; studentCardHasBack?: boolean; consentAcceptedAt: string };
export type ReviewApplication = ReviewSummary & { email: string; identity: ReviewIdentity; documentKinds: EvidenceKind[]; decisionOperationId: string; expiresAt: number; reviewVersion?: string };
export const reviewChecks = {
  identity_matches: 'Names, photos and CNIC match', enrollment_confirmed: 'Current enrollment confirmed against university records',
  email_checked: 'University email confirmed against university records', address_confirmed: 'Current address evidence checked',
  student_card_current: 'Student card is valid for the current term', evidence_readable: 'All required document sides are complete and readable',
} as const;
export type ReviewCheck = keyof typeof reviewChecks;
export const rejectionReasons = {
  unreadable_evidence: 'Upload clear, readable document photos.', identity_mismatch: 'Identity details do not match the evidence.',
  enrollment_unconfirmed: 'Current university enrollment could not be confirmed.', university_email_unconfirmed: 'University email could not be confirmed.',
  address_evidence_invalid: 'Provide valid current-address evidence.', student_card_expired: 'Provide a current student card.',
  student_card_back_missing: 'Upload the reverse side of the student card.', contact_reviewer: 'Contact your university reviewer for verification guidance.',
} as const;
export type RejectionReason = keyof typeof rejectionReasons;
export type DecisionInput = { operationId: string; requestId: string } & (
  { decision: 'approved'; checks: Record<ReviewCheck, boolean>; cardBackRequired: boolean; validUntil: string } |
  { decision: 'rejected'; reasonCode: RejectionReason }
);
export class StaffReviewError extends Error {
  constructor(message: string, public readonly uncertain = false, public readonly clearPrivate = false) { super(message); }
}
const uuid = (value: unknown): value is string => typeof value === 'string' && /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(value);
export const liveLease = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value) && value > Date.now() && value <= Date.now() + 31000;
const unavailable = () => new StaffReviewError('Private review could not be loaded. Refresh access and try again.');
export function reviewSummary(value: ReviewSummary) {
  if (!uuid(value?.requestId) || ![value.fullName, value.studentNo, value.campusName, value.universityName, value.submittedAt].every((item) => typeof item === 'string' && item.length <= 320)) throw unavailable();
  return { requestId: value.requestId, fullName: value.fullName, studentNo: value.studentNo, campusName: value.campusName, universityName: value.universityName, submittedAt: value.submittedAt };
}
export async function postPrivateReview(client: SupabaseClient, accountId: string, endpoint: 'staff-verification' | 'review-student-verification' | 'driver-staff-verification', body: object, signal: AbortSignal, decision = false) {
  const config = readPublicSupabaseConfig(process.env.EXPO_PUBLIC_SUPABASE_URL, process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
  const session = await client.auth.getSession();
  if (!config || session.error || session.data.session?.user.id !== accountId || signal.aborted) throw new StaffReviewError('Sign in again to continue.');
  let response: Response;
  try {
    response = await fetch(`${config.url}/functions/v1/${endpoint}`, { method: 'POST', signal,
      headers: { apikey: config.publishableKey, Authorization: `Bearer ${session.data.session.access_token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  } catch { throw new StaffReviewError(decision ? 'The decision was not confirmed. Refresh the queue before reviewing again.' : 'Private review could not be loaded. Check your connection and try again.', decision); }
  if (!response.ok) {
    const messages: Record<number, string> = { 401: 'Sign in again to continue.', 403: 'Refresh staff access. This review requires your current campus assignment and authenticator.',
      409: 'This application changed. Refresh the queue before reviewing again.', 410: 'This private preview expired or is unavailable. Refresh the application.', 429: 'Too many requests. Wait before trying again.' };
    throw new StaffReviewError(messages[response.status] ?? (decision ? 'The decision was not confirmed. Refresh the queue before reviewing again.' : 'Private review is temporarily unavailable.'), decision && (response.status >= 500 || response.status === 409), [401, 403, 410].includes(response.status));
  }
  return response;
}
export async function loadReviewQueue(client: SupabaseClient, accountId: string, signal: AbortSignal) {
  const startedAt = Date.now();
  const response = await postPrivateReview(client, accountId, 'staff-verification', { operation: 'queue' }, signal);
  const data = await response.json();
  const expiresAt = normalizePreviewLease(data.expiresAt, response.headers.get('date'), startedAt);
  if (!expiresAt || !Array.isArray(data.items) || data.items.length > 50) throw unavailable();
  return { items: data.items.map(reviewSummary) as ReviewSummary[], expiresAt };
}
export async function loadReviewApplication(client: SupabaseClient, accountId: string, requestId: string, signal: AbortSignal): Promise<ReviewApplication> {
  if (!uuid(requestId)) throw unavailable();
  const startedAt = Date.now();
  const response = await postPrivateReview(client, accountId, 'staff-verification', { operation: 'application', requestId }, signal);
  const data = await response.json(); reviewSummary(data);
  const expiresAt = normalizePreviewLease(data.expiresAt, response.headers.get('date'), startedAt);
  if (data.requestId !== requestId || !uuid(data.decisionOperationId) || !expiresAt || typeof data.email !== 'string' || (data.reviewVersion !== undefined && !/^[0-9a-f]{64}$/.test(data.reviewVersion))
    || !/^\d{13}$/.test(data.identity?.cnic) || typeof data.identity?.phone !== 'string' || typeof data.identity?.address?.line1 !== 'string'
    || !Array.isArray(data.documentKinds) || data.documentKinds.some((kind: string) => !(kind in evidenceLabels))) throw unavailable();
  return { ...data, expiresAt };
}
export async function loadReviewDocument(client: SupabaseClient, accountId: string, requestId: string, kind: EvidenceKind, signal: AbortSignal) {
  return loadPrivateReviewDocument(client, accountId, 'staff-verification', requestId, kind, signal);
}
export async function loadPrivateReviewDocument(client: SupabaseClient, accountId: string, endpoint: 'staff-verification' | 'driver-staff-verification', requestId: string, kind: string, signal: AbortSignal) {
  const startedAt = Date.now();
  const response = await postPrivateReview(client, accountId, endpoint, { operation: 'document', requestId, kind }, signal);
  const mime = response.headers.get('content-type'), expiresAt = normalizePreviewLease(Number(response.headers.get('x-preview-expires-at')), response.headers.get('date'), startedAt);
  if (!['image/jpeg', 'image/png'].includes(mime ?? '') || !expiresAt) throw unavailable();
  const bytes = new Uint8Array(await response.arrayBuffer());
  if (bytes.length < 1 || bytes.length > 500000 || !liveLease(expiresAt)) throw unavailable();
  // Memory-only data URI: no filesystem download or persistent image URL/cache.
  return { uri: privateImageDataUri(bytes, mime!), expiresAt };
}
export function reviewValidityDate(value: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const day = new Date(`${value}T00:00:00Z`);
  if (!Number.isFinite(day.getTime()) || day.toISOString().slice(0, 10) !== value) return null;
  const date = `${value}T23:59:59+05:00`;
  return Date.parse(date) > Date.now() ? date : null;
}
export async function recordReviewDecision(client: SupabaseClient, accountId: string, input: DecisionInput, signal: AbortSignal) {
  // UI wording differs from the canonical database/API status. Keep conversion at this boundary.
  const expectedStatus = input.decision === 'approved' ? 'verified' : 'rejected';
  let body;
  if (input.decision === 'approved') {
    const instant = Date.parse(input.validUntil);
    if (!Number.isFinite(instant)) throw new StaffReviewError('Choose a valid verification expiry date.');
    body = { ...input, decision: expectedStatus, validUntil: new Date(instant).toISOString() };
  } else body = { ...input, checks: {} };
  const response = await postPrivateReview(client, accountId, 'review-student-verification', body, signal, true);
  try {
    const result = await response.json();
    if (result.operationId !== input.operationId || result.status !== expectedStatus) throw new Error();
  } catch { throw new StaffReviewError('The decision was not confirmed. Refresh the queue before reviewing again.', true); }
}
