import type { SupabaseClient } from '@supabase/supabase-js';
import { readPublicSupabaseConfig } from '@/lib/supabase/config';
import { type EvidenceMap, requiredEvidence } from './evidenceTypes';
import { evidenceUploadBlob } from './evidenceFiles';

export type VerificationProfile = {
  id: string; full_name: string; student_no: string; verification_status: string; review_reason: string | null; verification_valid_until: string | null;
};
export type PrivateDraft = { cnic: string; phone: string; house: string; street: string; area: string; city: string; postalCode: string };
export async function getVerificationProfile(client: SupabaseClient, accountId: string) {
  const result = await client.from('profiles').select('id,full_name,student_no,verification_status,review_reason,verification_valid_until').eq('id', accountId).maybeSingle();
  if (result.error) throw new Error('Verification status could not be loaded. Please try again.');
  return result.data as VerificationProfile | null;
}
export function privateDraftErrors(draft: PrivateDraft) {
  const valid = (value: string, max: number, optional = false) => (optional && !value.trim()) || (value.trim().length >= 2 && value.trim().length <= max && !/[\x00-\x1f\x7f]/.test(value));
  return {
    cnic: /^(?:\d{13}|\d{5}-\d{7}-\d)$/.test(draft.cnic.trim()) ? undefined : 'Enter your 13-digit CNIC number.',
    phone: /^(?:\+92|0)3\d{9}$/.test(draft.phone.trim().replace(/[- ]/g, '')) ? undefined : 'Enter a valid Pakistan mobile number.',
    house: draft.house.trim().length >= 1 && draft.house.trim().length <= 80 && !/[\x00-\x1f\x7f]/.test(draft.house) ? undefined : 'Enter your house or flat and building.',
    street: valid(draft.street, 90) ? undefined : 'Enter your street.',
    area: valid(draft.area, 100) ? undefined : 'Enter your area.',
    city: valid(draft.city, 100) ? undefined : 'Enter your city.',
    postalCode: valid(draft.postalCode, 20, true) ? undefined : 'Check your postal code.',
  };
}
export class SubmissionError extends Error {
  constructor(public readonly uncertain: boolean, message: string) { super(message); }
}
export async function submitVerification(client: SupabaseClient, accountId: string, draft: PrivateDraft, photos: EvidenceMap, hasBack: boolean, confirmations: { consentAccepted: boolean; addressConfirmed: boolean; detailsAccurate: boolean }, signal: AbortSignal) {
  if (confirmations.consentAccepted !== true || confirmations.addressConfirmed !== true || confirmations.detailsAccurate !== true) throw new SubmissionError(false, 'Confirm your address, accuracy and consent before submitting.');
  const config = readPublicSupabaseConfig(process.env.EXPO_PUBLIC_SUPABASE_URL, process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
  const session = await client.auth.getSession();
  if (!config || session.error || session.data.session?.user.id !== accountId) throw new SubmissionError(false, 'Sign in again to continue.');
  if (Object.values(privateDraftErrors(draft)).some(Boolean)) throw new SubmissionError(false, 'Check your private details before submitting.');
  const form = new FormData();
  form.append('identity', JSON.stringify({
    cnic: draft.cnic.trim(), phone: draft.phone.trim(),
    address: { line1: `${draft.house.trim()}, ${draft.street.trim()}`, area: draft.area.trim(), city: draft.city.trim(), postalCode: draft.postalCode.trim() },
    consentAccepted: confirmations.consentAccepted, addressConfirmed: confirmations.addressConfirmed, detailsAccurate: confirmations.detailsAccurate,
  }));
  form.append('studentCardHasBack', String(hasBack));
  for (const kind of requiredEvidence(hasBack)) {
    const photo = photos[kind];
    if (!photo || photo.size <= 0 || photo.size > 500000) throw new SubmissionError(false, 'Add every required document photo.');
    try { form.append(kind, evidenceUploadBlob(photo), `${kind}.jpg`); }
    catch { throw new SubmissionError(false, 'A selected photo is no longer available. Choose it again before submitting.'); }
  }
  let response: Response;
  try {
    // A bounded upload timeout separate from the client's 15-second auth/read timeout.
    response = await fetch(`${config.url}/functions/v1/submit-student-verification`, {
      method: 'POST', headers: { apikey: config.publishableKey, Authorization: `Bearer ${session.data.session.access_token}` }, body: form, signal,
    });
  } catch (error) {
    if (__DEV__) {
      const message = error instanceof Error ? error.message : '';
      const category = signal.aborted ? 'aborted' : message.includes('Unsupported FormDataPart') ? 'unsupported-part'
        : message.includes('Unsupported BodyInit') ? 'unsupported-body' : /file|bytes|read/i.test(message) ? 'file-read'
        : /network|connection|fetch|SSL|host/i.test(message) ? 'network' : 'unknown';
      console.info('Verification upload transport category:', category);
    }
    throw new SubmissionError(true, 'Submission could not be confirmed. Refresh your status before trying again.');
  }
  // Development diagnostics contain no session, account, URL, request body or exception.
  if (__DEV__) console.info('Verification upload HTTP status:', response.status);
  if (!response.ok) {
    const messages: Record<number, string> = {
      400: 'Check your details and every required photo. Choose clear JPEG or PNG images.',
      401: 'Sign in again to continue.', 403: 'Verification is unavailable for this account.',
      409: 'Your profile may already be submitted. Refresh your verification status.',
      429: 'An upload is in progress or you have tried too often. Wait before submitting again.',
    };
    throw new SubmissionError(response.status === 409 || response.status >= 500, messages[response.status] ?? 'Submission could not be confirmed. Refresh your status before trying again.');
  }
  let result;
  try { result = await response.json(); } catch { throw new SubmissionError(true, 'Submission could not be confirmed. Refresh your status.'); }
  if (response.status !== 201 || result.status !== 'pending' || !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(result.requestId ?? '')) {
    throw new SubmissionError(true, 'Submission could not be confirmed. Refresh your status.');
  }
  return result.requestId as string;
}
