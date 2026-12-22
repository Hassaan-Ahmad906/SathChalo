import type { SupabaseClient } from '@supabase/supabase-js';
import { readPublicSupabaseConfig } from '@/lib/supabase/config';
import { evidenceUploadBlob } from '@/features/verification/evidenceFiles';
import type { EvidencePhoto } from '@/features/verification/evidenceTypes';
import type { StudentSummary } from '@/features/portal/portalStatus';

export const driverEvidenceLabels = { licence_front: 'Driving licence · front', licence_back: 'Driving licence · back', vehicle_registration: 'Registration evidence', vehicle_photo: 'Vehicle photo' } as const;
export type DriverEvidenceKind = keyof typeof driverEvidenceLabels;
export const driverEvidenceKinds = Object.keys(driverEvidenceLabels) as DriverEvidenceKind[];
export type DriverPhotos = Partial<Record<DriverEvidenceKind, EvidencePhoto>>;
export type DriverStatus = 'draft' | 'pending' | 'verified' | 'rejected' | 'suspended' | 'revoked';
export type DriverCredential = { licence_class: string; expires_on: string; status: DriverStatus; approved_vehicle_types: string[] };
export type Vehicle = { id: string; vehicle_type: 'car' | 'motorcycle'; model: string; color: string; passenger_capacity: number; status: DriverStatus };
export type DriverRequest = { id: string; vehicle_id: string; status: 'pending' | 'verified' | 'rejected'; review_reason: string | null };
export type DriverSnapshot = { profile: StudentSummary | null; credential: DriverCredential | null; vehicles: Vehicle[]; request: DriverRequest | null; eligible: boolean };
export type DriverDraft = { licenceNumber: string; licenceClass: string; expiry: string; vehicleType: 'car' | 'motorcycle'; model: string; color: string; plate: string; capacity: string };
export const emptyDriverDraft: DriverDraft = { licenceNumber: '', licenceClass: '', expiry: '', vehicleType: 'car', model: '', color: '', plate: '', capacity: '' };
const uuid = (value: unknown): value is string => typeof value === 'string' && /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(value);
export class DriverSubmissionError extends Error {
  constructor(message: string, public readonly uncertain = false) { super(message); }
}

export function licenceExpiryISO(value: string, now: number): string | null {
  if (!/^\d{2}\/\d{2}\/\d{4}$/.test(value)) return null;
  const [day, month, year] = value.split('/'), date = `${year}-${month}-${day}`;
  const parsed = new Date(`${date}T00:00:00Z`);
  if (!Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date || Date.parse(`${date}T23:59:59.999+05:00`) <= now) return null;
  return date;
}
export const displayLicenceDate = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value) ? value.split('-').reverse().join('/') : '';
export function driverDraftErrors(draft: DriverDraft, now: number) {
  const text = (value: string, max: number) => value.trim().length >= 2 && value.trim().length <= max && !/[\x00-\x1f\x7f]/.test(value);
  const capacity = Number(draft.capacity);
  return {
    licenceNumber: text(draft.licenceNumber, 80) ? undefined : 'Enter your licence number.',
    licenceClass: text(draft.licenceClass, 80) && /[A-Za-z]/.test(draft.licenceClass) ? undefined : 'Enter the vehicle class printed on your licence.',
    expiry: licenceExpiryISO(draft.expiry, now) ? undefined : 'Enter a valid, unexpired date as DD/MM/YYYY.',
    model: text(draft.model, 100) ? undefined : 'Enter the vehicle make and model.',
    color: text(draft.color, 40) ? undefined : 'Enter the vehicle color.',
    plate: text(draft.plate, 32) ? undefined : 'Enter the registration plate.',
    capacity: /^[1-8]$/.test(draft.capacity) && Number.isInteger(capacity) && (draft.vehicleType === 'car' || (draft.vehicleType === 'motorcycle' && capacity === 1)) ? undefined : 'Choose the total number of occupants, including the driver.',
  };
}
export async function loadDriverSnapshot(client: SupabaseClient, accountId: string, signal: AbortSignal): Promise<DriverSnapshot> {
  const [profile, credential, vehicles, request] = await Promise.all([
    client.from('profiles').select('full_name,verification_status,verification_valid_until').eq('id', accountId).abortSignal(signal).maybeSingle(),
    client.from('driver_credentials').select('licence_class,expires_on,status,approved_vehicle_types').eq('user_id', accountId).abortSignal(signal).maybeSingle(),
    client.from('vehicles').select('id,vehicle_type,model,color,passenger_capacity,status').eq('driver_id', accountId).order('created_at', { ascending: false }).limit(50).abortSignal(signal),
    client.from('driver_verification_requests').select('id,vehicle_id,status,review_reason').eq('user_id', accountId).order('submitted_at', { ascending: false }).limit(1).abortSignal(signal).maybeSingle(),
  ]);
  if (signal.aborted || [profile, credential, vehicles, request].some((result) => result.error) || vehicles.data?.length === 50) throw new DriverSubmissionError('Your driver status could not be loaded. Please try again.');
  let eligible = false;
  if (credential.data?.status === 'verified') {
    for (const vehicle of vehicles.data ?? []) if (vehicle.status === 'verified') {
      const result = await client.rpc('get_my_driver_eligibility', { p_vehicle_id: vehicle.id }).abortSignal(signal);
      if (result.error || signal.aborted) throw new DriverSubmissionError('Your driver status could not be loaded. Please try again.');
      eligible ||= result.data === true;
    }
  }
  return { profile: profile.data as StudentSummary | null, credential: credential.data as DriverCredential | null, vehicles: vehicles.data as Vehicle[], request: request.data as DriverRequest | null, eligible };
}

export async function submitDriverApplication(client: SupabaseClient, accountId: string, draft: DriverDraft, vehicleId: string | null, photos: DriverPhotos, consent: boolean, signal: AbortSignal) {
  const config = readPublicSupabaseConfig(process.env.EXPO_PUBLIC_SUPABASE_URL, process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
  const session = await client.auth.getSession();
  if (!config || session.error || session.data.session?.user.id !== accountId || signal.aborted) throw new DriverSubmissionError('Sign in again to continue.');
  if (!consent || Object.values(driverDraftErrors(draft, Date.now())).some(Boolean) || (vehicleId !== null && !uuid(vehicleId))) throw new DriverSubmissionError('Check your driver details and consent before submitting.');
  const form = new FormData();
  for (const kind of driverEvidenceKinds) {
    const photo = photos[kind];
    if (!photo || photo.size < 1 || photo.size > 500000) throw new DriverSubmissionError('Add all four required photos.');
    try { form.append(kind, evidenceUploadBlob(photo), `${kind}.jpg`); }
    catch { throw new DriverSubmissionError('A photo is no longer available. Please choose it again.'); }
  }
  const expiresOn = licenceExpiryISO(draft.expiry, Date.now())!;
  // Owner/campus and approval state are derived and checked by SQL, never sent as editable fields.
  const driver = await client.rpc('save_driver_draft', { p_licence_class: draft.licenceClass.trim(), p_expires_on: expiresOn }).abortSignal(signal);
  if (driver.error || driver.data !== accountId) throw new DriverSubmissionError('Your driver details could not be confirmed. Refresh driver status before trying again.', true);
  const vehicle = await client.rpc('save_vehicle_draft', { p_vehicle_id: vehicleId, p_vehicle_type: draft.vehicleType, p_model: draft.model.trim(), p_color: draft.color.trim(), p_passenger_capacity: Number(draft.capacity) }).abortSignal(signal);
  if (vehicle.error || !uuid(vehicle.data)) throw new DriverSubmissionError('Your vehicle details could not be confirmed. Refresh driver status before trying again.', true);
  form.append('vehicleId', vehicle.data);
  form.append('details', JSON.stringify({ licenceNumber: draft.licenceNumber.trim(), licenceClass: draft.licenceClass.trim(), expiresOn, plate: draft.plate.trim(),
    consentAccepted: true, detailsAccurate: true, licenceBelongsToMe: true, vehicleUseAuthorized: true }));
  let response: Response;
  try {
    response = await fetch(`${config.url}/functions/v1/submit-driver-verification`, { method: 'POST', signal, body: form,
      headers: { apikey: config.publishableKey, Authorization: `Bearer ${session.data.session.access_token}` } });
  } catch { throw new DriverSubmissionError('Submission could not be confirmed. Refresh driver status before trying again.', true); }
  if (!response.ok) {
    const messages: Record<number, string> = { 400: 'Check your licence, vehicle details and all four photos.', 401: 'Sign in again to continue.',
      403: 'Driver applications are unavailable for this account.', 409: 'Your application may have changed. Refresh driver status.', 429: 'Please wait before submitting another application, then refresh driver status.' };
    throw new DriverSubmissionError(messages[response.status] ?? 'Submission could not be confirmed. Refresh driver status before trying again.', response.status !== 400);
  }
  try {
    const result = await response.json();
    if (response.status !== 201 || result.status !== 'pending' || !uuid(result.requestId)) throw new Error();
    return result.requestId as string;
  } catch { throw new DriverSubmissionError('Submission could not be confirmed. Refresh driver status before trying again.', true); }
}
