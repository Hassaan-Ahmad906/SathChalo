import type { SupabaseClient } from '@supabase/supabase-js';
import { normalizePreviewLease } from '@/lib/privacy/previewLease';
import { driverEvidenceLabels, type DriverEvidenceKind } from '@/features/driver/driverRepository';
import { loadPrivateReviewDocument, postPrivateReview, reviewSummary, StaffReviewError, type ReviewSummary } from './staffReviewRepository';

export type DriverReviewApplication = ReviewSummary & {
  email: string; details: { licenceNumber: string; licenceClass: string; expiresOn: string; plate: string; registeredOwner?: string; consentAcceptedAt: string };
  vehicle: { type: 'car' | 'motorcycle'; model: string; color: string; passengerCapacity: number };
  documentKinds: DriverEvidenceKind[]; decisionOperationId: string; expiresAt: number; reviewVersion?: string;
};
export const driverReviewChecks = {
  licence_identity_matches: 'Licence identity matches the verified student', licence_current: 'Licence is current and valid',
  licence_class_permits_vehicle: 'Licence class permits the selected vehicle', vehicle_registration_valid: 'Registration and vehicle-use authorization checked',
  vehicle_evidence_matches: 'Vehicle photos match the submitted details', capacity_checked: 'Safe total capacity checked against evidence',
} as const;
export type DriverReviewCheck = keyof typeof driverReviewChecks;
export const driverRejectionReasons = {
  unreadable_licence: 'Upload clear photos of both licence sides.', expired_licence: 'Provide a current, unexpired driving licence.',
  licence_identity_mismatch: 'The licence identity does not match your verified student profile.', licence_class_mismatch: 'Provide a licence class that permits this vehicle.',
  registration_unconfirmed: 'Provide readable registration and vehicle-use authorization evidence.', vehicle_evidence_invalid: 'Replace the vehicle photos with clear matching evidence.',
  capacity_mismatch: 'Correct the declared vehicle capacity and supporting evidence.', contact_reviewer: 'Contact your university reviewer for driver verification guidance.',
} as const;
export type DriverRejectionReason = keyof typeof driverRejectionReasons;
export type DriverDecisionInput = { operationId: string; requestId: string } & (
  { decision: 'approved'; checks: Record<DriverReviewCheck, boolean>; approvedVehicleTypes: ('car' | 'motorcycle')[]; approvedCapacity: number } |
  { decision: 'rejected'; reasonCode: DriverRejectionReason }
);
const uuid = (value: unknown): value is string => typeof value === 'string' && /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(value);
const unavailable = () => new StaffReviewError('Private driver review could not be loaded. Refresh the queue and try again.');
const text = (value: unknown, max: number): value is string => typeof value === 'string' && value.length >= 1 && value.length <= max;
export async function loadDriverReviewQueue(client: SupabaseClient, accountId: string, signal: AbortSignal) {
  const startedAt = Date.now();
  const response = await postPrivateReview(client, accountId, 'driver-staff-verification', { operation: 'queue' }, signal);
  const data = await response.json(), expiresAt = normalizePreviewLease(data.expiresAt, response.headers.get('date'), startedAt);
  if (!expiresAt || !Array.isArray(data.items) || data.items.length > 50) throw unavailable();
  return { items: data.items.map(reviewSummary) as ReviewSummary[], expiresAt };
}
export async function loadDriverReviewApplication(client: SupabaseClient, accountId: string, requestId: string, signal: AbortSignal): Promise<DriverReviewApplication> {
  if (!uuid(requestId)) throw unavailable();
  const startedAt = Date.now();
  const response = await postPrivateReview(client, accountId, 'driver-staff-verification', { operation: 'application', requestId }, signal);
  const data = await response.json(), base = reviewSummary(data), expiresAt = normalizePreviewLease(data.expiresAt, response.headers.get('date'), startedAt);
  const details = data.details, vehicle = data.vehicle;
  const expiry = new Date(`${details?.expiresOn}T00:00:00Z`);
  if (!expiresAt || data.requestId !== requestId || !uuid(data.decisionOperationId) || !text(data.email, 320) || (data.reviewVersion !== undefined && !/^[0-9a-f]{64}$/.test(data.reviewVersion))
    || !text(details?.licenceNumber, 80) || !text(details?.licenceClass, 80) || !/^\d{4}-\d{2}-\d{2}$/.test(details?.expiresOn ?? '') || !Number.isFinite(expiry.getTime()) || expiry.toISOString().slice(0, 10) !== details.expiresOn || !text(details?.plate, 32)
    || !Number.isFinite(Date.parse(details?.consentAcceptedAt)) || (details.registeredOwner !== undefined && !text(details.registeredOwner, 120))
    || !['car', 'motorcycle'].includes(vehicle?.type) || !text(vehicle?.model, 100) || !text(vehicle?.color, 40)
    || !Number.isInteger(vehicle?.passengerCapacity) || vehicle.passengerCapacity < 1 || vehicle.passengerCapacity > 8 || (vehicle.type === 'motorcycle' && vehicle.passengerCapacity !== 1)
    || !Array.isArray(data.documentKinds) || data.documentKinds.some((kind: string) => !Object.hasOwn(driverEvidenceLabels, kind)) || new Set(data.documentKinds).size !== data.documentKinds.length) throw unavailable();
  // Whitelist private display data; never retain server binding IDs, keys, paths or ciphertext.
  return { ...base, email: data.email, details: { licenceNumber: details.licenceNumber, licenceClass: details.licenceClass, expiresOn: details.expiresOn, plate: details.plate,
    ...(details.registeredOwner === undefined ? {} : { registeredOwner: details.registeredOwner }), consentAcceptedAt: details.consentAcceptedAt },
    vehicle: { type: vehicle.type, model: vehicle.model, color: vehicle.color, passengerCapacity: vehicle.passengerCapacity },
    documentKinds: data.documentKinds, decisionOperationId: data.decisionOperationId, expiresAt, ...(data.reviewVersion === undefined ? {} : { reviewVersion: data.reviewVersion }) };
}
export async function loadDriverReviewDocument(client: SupabaseClient, accountId: string, requestId: string, kind: DriverEvidenceKind, signal: AbortSignal) {
  if (!uuid(requestId) || !Object.hasOwn(driverEvidenceLabels, kind)) throw unavailable();
  return loadPrivateReviewDocument(client, accountId, 'driver-staff-verification', requestId, kind, signal);
}
export async function recordDriverReviewDecision(client: SupabaseClient, accountId: string, input: DriverDecisionInput, signal: AbortSignal) {
  if (!uuid(input.operationId) || !uuid(input.requestId) || !['approved', 'rejected'].includes(input.decision)) throw new StaffReviewError('Refresh the application before recording a decision.');
  let body;
  if (input.decision === 'approved') {
    if (Object.keys(driverReviewChecks).some(key => input.checks[key as DriverReviewCheck] !== true)
      || !Number.isInteger(input.approvedCapacity) || input.approvedCapacity < 1 || input.approvedCapacity > 8
      || !input.approvedVehicleTypes.length || input.approvedVehicleTypes.length > 2 || new Set(input.approvedVehicleTypes).size !== input.approvedVehicleTypes.length
      || input.approvedVehicleTypes.some(type => !['car', 'motorcycle'].includes(type))) throw new StaffReviewError('Complete every driver check, permitted vehicle type and reviewed capacity.');
    body = { operation: 'decision', operationId: input.operationId, requestId: input.requestId, decision: 'verified',
      checks: Object.fromEntries(Object.keys(driverReviewChecks).map(key => [key, true])), approvedVehicleTypes: [...input.approvedVehicleTypes].sort(), approvedCapacity: input.approvedCapacity };
  } else {
    if (!Object.hasOwn(driverRejectionReasons, input.reasonCode)) throw new StaffReviewError('Choose driver resubmission guidance.');
    body = { operation: 'decision', operationId: input.operationId, requestId: input.requestId, decision: 'rejected', checks: {}, reasonCode: input.reasonCode };
  }
  const response = await postPrivateReview(client, accountId, 'driver-staff-verification', body, signal, true);
  try { const result = await response.json(); if (result.operationId !== input.operationId || result.status !== body.decision) throw new Error(); }
  catch { throw new StaffReviewError('The driver decision was not confirmed. Refresh the queue before reviewing again.', true); }
}
