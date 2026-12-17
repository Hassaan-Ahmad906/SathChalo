import type { SupabaseClient } from '@supabase/supabase-js';

export type StaffAssignment = { id: string; role: 'university_admin' | 'coordinator' | 'system_admin'; university_id: string | null; campus_id: string | null; expires_at: string | null; universityName?: string; campusName?: string };
export type StaffSnapshot = { assignments: StaffAssignment[]; factorId?: string; pendingFactorIds: string[]; confirmed: boolean };
export type AuthenticatorEnrollment = { id: string; secret: string; qr: string | null };
export class StaffAccessError extends Error {}
const unavailable = () => new StaffAccessError('Staff access could not be loaded. Please try again.');
const friendlyName = 'SathChalo staff';

export async function getStaffAssignments(client: SupabaseClient, accountId: string): Promise<StaffAssignment[]> {
  const result = await client.from('staff_assignments').select('id,role,university_id,campus_id,expires_at')
    .eq('user_id', accountId).eq('is_active', true);
  if (result.error) throw unavailable();
  const rows = (result.data as StaffAssignment[]).filter((row) => ['university_admin', 'coordinator', 'system_admin'].includes(row.role)
    && (row.expires_at === null || Date.parse(row.expires_at) > Date.now()));
  const scoped = rows.filter((row) => row.campus_id && row.university_id);
  if (!scoped.length) return rows.filter((row) => row.role === 'system_admin' && !row.campus_id && !row.university_id);
  const [campuses, universities] = await Promise.all([
    client.from('campuses').select('id,university_id,name').in('id', scoped.map((row) => row.campus_id!)),
    client.from('universities').select('id,name').in('id', scoped.map((row) => row.university_id!)),
  ]);
  if (campuses.error || universities.error) throw unavailable();
  return rows.flatMap((row) => {
    if (row.role === 'system_admin' && !row.campus_id && !row.university_id) return [row];
    const campus = campuses.data.find((value) => value.id === row.campus_id && value.university_id === row.university_id);
    const university = universities.data.find((value) => value.id === row.university_id);
    return campus && university ? [{ ...row, campusName: campus.name, universityName: university.name }] : [];
  });
}

export async function getStaffSnapshot(client: SupabaseClient, accountId: string): Promise<StaffSnapshot> {
  const assignments = await getStaffAssignments(client, accountId);
  if (!assignments.length) return { assignments, pendingFactorIds: [], confirmed: false };
  const factors = await client.auth.mfa.listFactors();
  const assurance = await client.auth.mfa.getAuthenticatorAssuranceLevel();
  if (factors.error || assurance.error) throw unavailable();
  return {
    assignments, factorId: factors.data.totp[0]?.id,
    pendingFactorIds: factors.data.all.filter((factor) => factor.factor_type === 'totp' && factor.status === 'unverified' && factor.friendly_name === friendlyName).map((factor) => factor.id),
    // UI navigation only. Every privileged endpoint independently verifies signed AAL2 and scope.
    confirmed: factors.data.totp.length > 0 && assurance.data.currentLevel === 'aal2',
  };
}

export async function enrollStaffAuthenticator(client: SupabaseClient, accountId: string): Promise<AuthenticatorEnrollment> {
  if (!(await getStaffAssignments(client, accountId)).length) throw new StaffAccessError('No active staff assignment is available.');
  const result = await client.auth.mfa.enroll({ factorType: 'totp', friendlyName, issuer: 'SathChalo' });
  if (result.error) throw new StaffAccessError('Authenticator setup could not be started. Please try again.');
  const { id, totp } = result.data;
  if (!id || !/^[A-Z2-7]{16,128}$/.test(totp.secret)) throw new StaffAccessError('Authenticator setup is unavailable. Refresh access before trying again.');
  const raw = totp.qr_code.replace(/^data:image\/svg\+xml;utf-8,/, '');
  const qr = raw.length <= 100000 && /<svg[\s>]/i.test(raw) && !/<\s*(?:script|foreignObject|image|use)\b|\bhref\s*=|\bon[a-z]+\s*=|<!/i.test(raw) ? raw : null;
  return { id, secret: totp.secret, qr };
}

export async function restartIncompleteAuthenticator(client: SupabaseClient, accountId: string, pendingIds: string[]) {
  if (!(await getStaffAssignments(client, accountId)).length) throw new StaffAccessError('No active staff assignment is available.');
  const factors = await client.auth.mfa.listFactors();
  if (factors.error || factors.data.totp.length) throw new StaffAccessError('Refresh access before changing authenticator setup.');
  for (const id of pendingIds) {
    const factor = factors.data.all.find((value) => value.id === id && value.factor_type === 'totp' && value.status === 'unverified' && value.friendly_name === friendlyName);
    if (!factor) throw new StaffAccessError('Authenticator setup changed. Refresh access.');
    const removed = await client.auth.mfa.unenroll({ factorId: id });
    if (removed.error) throw new StaffAccessError('Incomplete setup could not be cleared. Refresh access.');
  }
}

export async function verifyStaffAuthenticator(client: SupabaseClient, accountId: string, factorId: string, code: string) {
  if (!/^\d{6}$/.test(code)) throw new StaffAccessError('Enter the six-digit code from your authenticator.');
  if (!(await getStaffAssignments(client, accountId)).length) throw new StaffAccessError('No active staff assignment is available.');
  const result = await client.auth.mfa.challengeAndVerify({ factorId, code });
  if (result.error) throw new StaffAccessError(result.error.status === 429 ? 'Too many attempts. Wait before trying again.' : 'That code could not be verified. Use the current code from your authenticator.');
  const snapshot = await getStaffSnapshot(client, accountId);
  if (!snapshot.confirmed) throw new StaffAccessError('Staff access could not be confirmed. Refresh access.');
  return snapshot;
}
