import { campusChoiceStore } from './campusChoiceStore';
export type CampusChoice = { universityId: string; campusId: string };
const uuid = (v: unknown): v is string => typeof v === 'string' && /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(v);
export function validCampusChoice(value: unknown): value is CampusChoice {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const choice = value as Record<string, unknown>;
  return uuid(choice.universityId) && uuid(choice.campusId);
}
export async function rememberCampusChoice(accountId: string, choice: CampusChoice) {
  if (!uuid(accountId) || !validCampusChoice(choice)) return;
  // Preferences are hints, never authority. A storage failure must not undo login.
  try { await campusChoiceStore.set('campus-choice-' + accountId, JSON.stringify({ universityId: choice.universityId, campusId: choice.campusId })); } catch { /* Optional prefill only. */ }
}
export async function readCampusChoice(accountId: string): Promise<CampusChoice | null> {
  if (!uuid(accountId)) return null;
  try {
    const raw = await campusChoiceStore.get('campus-choice-' + accountId);
    if (!raw || raw.length > 200) return null;
    const choice: unknown = JSON.parse(raw);
    return validCampusChoice(choice) ? choice : null;
  } catch { return null; }
}
