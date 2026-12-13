import type { SupabaseClient } from '@supabase/supabase-js';
export type AccountNotice = { id: string; action: 'warn' | 'suspend'; reason: string; createdAt: string; canAppeal: boolean; appealStatus: 'open' | 'accepted' | 'denied' | null; appealDecision: string | null; appealOperationId: string | null };
export type AppealDraft = { decisionId: string; operationId: string; details: string };
export class NoticeError extends Error { constructor(message = 'Account notices could not be loaded. Try again.', public uncertain = false) { super(message); } }
const uid = (v: unknown): string => { if (typeof v !== 'string' || !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(v)) throw new NoticeError(); return v; };
const text = (v: unknown): string => { if (typeof v !== 'string' || v.length > 1000) throw new NoticeError(); return v; };
async function rpc(client: SupabaseClient, who: string, name: string, args: Record<string, unknown>, signal: AbortSignal, write = false) {
  const session = await client.auth.getSession(); if (signal.aborted || session.error || session.data.session?.user.id !== who) throw new NoticeError('Sign in again to view notices.');
  try {
    const result = await client.rpc(name, args).setHeader('Authorization', 'Bearer ' + session.data.session.access_token).abortSignal(signal);
    if (result.error) throw new NoticeError(result.error.code === '23505' ? 'An appeal is already recorded. Check its status.' : result.status === 401 || result.status === 403 ? 'This notice is unavailable. Contact your university for help.' : 'The result could not be confirmed. Check the latest status.', write && (result.status === 0 || result.status >= 500));
    return result.data;
  } catch (e) { if (e instanceof NoticeError) throw e; throw new NoticeError('The result could not be confirmed. Check the latest status.', write); }
}
export async function accountNotices(client: SupabaseClient, who: string, signal: AbortSignal): Promise<AccountNotice[]> {
  const data = await rpc(client, who, 'get_my_moderation', {}, signal);
  if (!Array.isArray(data) || data.length > 20) throw new NoticeError();
  return data.map(v => {
    if (!v || typeof v !== 'object' || !['warn', 'suspend'].includes(v.action) || typeof v.canAppeal !== 'boolean' || !Number.isFinite(Date.parse(v.createdAt))
      || (v.appealStatus !== null && !['open', 'accepted', 'denied'].includes(v.appealStatus))) throw new NoticeError();
    return { id: uid(v.id), action: v.action, reason: text(v.reason), createdAt: v.createdAt, canAppeal: v.canAppeal,
      appealStatus: v.appealStatus, appealDecision: v.appealDecision === null ? null : text(v.appealDecision), appealOperationId: v.appealOperationId === null ? null : uid(v.appealOperationId) };
  });
}
export async function submitAppeal(client: SupabaseClient, who: string, draft: AppealDraft, signal: AbortSignal) {
  uid(draft.decisionId); uid(draft.operationId);
  if (draft.details.trim().length < 10 || draft.details.length > 1000) throw new NoticeError('Describe your appeal in 10 to 1000 characters.');
  const result = await rpc(client, who, 'submit_moderation_appeal', { p_decision: draft.decisionId, p_operation: draft.operationId, p_details: draft.details.replace(/[\r\n\t]+/g, ' ').trim() }, signal, true);
  try { if (!result || !['open', 'accepted', 'denied'].includes(result.status)) throw new NoticeError(); return { id: uid(result.id), status: result.status as string }; }
  catch { throw new NoticeError('The appeal could not be confirmed. Check its status.', true); }
}
