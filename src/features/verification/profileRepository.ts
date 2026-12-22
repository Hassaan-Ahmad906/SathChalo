import type { SupabaseClient } from '@supabase/supabase-js';

export type University = { id: string; name: string };
export type Campus = { id: string; university_id: string; name: string; city: string };
export type Profile = {
  id: string; university_id: string; campus_id: string; full_name: string; student_no: string;
  verification_status: 'draft' | 'pending' | 'verified' | 'rejected' | 'suspended' | 'deactivated';
};
export type ProfileDraft = Pick<Profile, 'full_name' | 'student_no' | 'university_id' | 'campus_id'>;
const fields = 'id,university_id,campus_id,full_name,student_no,verification_status';
export const unavailableMessage = 'Your profile could not be loaded. Please try again or contact your university reviewer.';

export async function loadUniversities(client: SupabaseClient): Promise<University[]> {
  const result = await client.from('universities').select('id,name').eq('is_active', true).order('name').limit(500);
  if (result.error || result.data.length === 500) throw new Error(unavailableMessage);
  return result.data as University[];
}
export async function loadProfile(client: SupabaseClient, accountId: string) {
  const [universities, profile] = await Promise.all([
    loadUniversities(client),
    client.from('profiles').select(fields).eq('id', accountId).maybeSingle(),
  ]);
  if (profile.error) throw new Error(unavailableMessage);
  return { universities, profile: profile.data as Profile | null };
}
export async function loadCampuses(client: SupabaseClient, universityId: string) {
  const result = await client.from('campuses').select('id,university_id,name,city')
    .eq('university_id', universityId).eq('is_active', true).order('name').limit(500);
  if (result.error || result.data.length === 500) throw new Error(unavailableMessage);
  return result.data as Campus[];
}
export function validateProfile(draft: ProfileDraft) {
  const validText = (value: string, max: number) => value.trim().length >= 2 && value.trim().length <= max && !/[\x00-\x1f\x7f]/.test(value);
  return {
    name: validText(draft.full_name, 120) ? undefined : 'Enter your full legal name.',
    roll: validText(draft.student_no, 64) ? undefined : 'Enter your student or roll number.',
    university: draft.university_id ? undefined : 'Choose your university.',
    campus: draft.campus_id ? undefined : 'Choose your campus.',
  };
}
export async function saveProfile(client: SupabaseClient, accountId: string, draft: ProfileDraft, exists: boolean) {
  // Explicit whitelist: no identity, phone, status or approval fields in profile writes.
  const values = { full_name: draft.full_name.trim(), student_no: draft.student_no.trim(), university_id: draft.university_id, campus_id: draft.campus_id };
  const query = exists
    ? client.from('profiles').update(values).eq('id', accountId).in('verification_status', ['draft', 'rejected'])
    : client.from('profiles').insert({ id: accountId, ...values });
  const result = await query.select(fields).single();
  if (result.error || !result.data) throw new Error('Your profile could not be saved. Reload and try again, or contact your university reviewer.');
  return result.data as Profile;
}
