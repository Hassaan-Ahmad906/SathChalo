import type { SupabaseClient } from '@supabase/supabase-js';
export const reportCategories = { unsafe_driving: 'Unsafe driving', harassment: 'Harassment', misconduct: 'Misconduct', no_show: 'Did not arrive', other: 'Something else' } as const;
export type Category = keyof typeof reportCategories;
export type Feedback = { bookingId: string; rideId: string; displayName: string; canRate: boolean; canReport: boolean;
  rating: { operationId: string; score: number; comment: string | null } | null; report: { id: string; operationId: string; status: 'open' | 'resolved' | 'dismissed'; category: Category; details: string; decision: string | null } | null };
export type FeedbackAction = { kind: 'rating'; operationId: string; score: number; comment: string }
  | { kind: 'report'; operationId: string; category: Category; details: string };
export class FeedbackError extends Error { constructor(message = 'Trip feedback could not be loaded. Try again.', public uncertain = false) { super(message); } }
const object = (v: unknown): Record<string, unknown> => { if (!v || typeof v !== 'object' || Array.isArray(v)) throw new FeedbackError(); return v as Record<string, unknown>; };
const id = (v: unknown): string => { if (typeof v !== 'string' || !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(v)) throw new FeedbackError(); return v; };
const text = (v: unknown, max: number): string => { if (typeof v !== 'string' || v.length > max) throw new FeedbackError(); return v; };
function parse(value: unknown, booking: string): Feedback {
  const r = object(value); if (r.bookingId !== booking || typeof r.canRate !== 'boolean' || typeof r.canReport !== 'boolean') throw new FeedbackError();
  const rating = r.rating === null ? null : object(r.rating), report = r.report === null ? null : object(r.report);
  if (rating && (!Number.isInteger(rating.score) || (rating.score as number) < 1 || (rating.score as number) > 5)) throw new FeedbackError();
  if (report && (!['open', 'resolved', 'dismissed'].includes(report.status as string) || !Object.hasOwn(reportCategories, report.category as string))) throw new FeedbackError();
  return { bookingId: id(r.bookingId), rideId: id(r.rideId), displayName: text(r.displayName, 120), canRate: r.canRate, canReport: r.canReport,
    rating: rating ? { operationId: id(rating.operationId), score: rating.score as number, comment: rating.comment === null ? null : text(rating.comment, 500) } : null,
    report: report ? { id: id(report.id), operationId: id(report.operationId), status: report.status as 'open' | 'resolved' | 'dismissed', category: report.category as Category,
      details: text(report.details, 1000), decision: report.decision === null ? null : text(report.decision, 1000) } : null };
}
async function rpc(client: SupabaseClient, who: string, name: string, args: Record<string, unknown>, signal: AbortSignal, write = false) {
  const session = await client.auth.getSession();
  if (signal.aborted || session.error || session.data.session?.user.id !== who) throw new FeedbackError('Sign in again to view trip feedback.');
  try {
    const result = await client.rpc(name, args).setHeader('Authorization', 'Bearer ' + session.data.session.access_token).abortSignal(signal);
    if (result.error) {
      if (result.error.code === '23505') throw new FeedbackError('This feedback is already recorded. Refresh to see it.');
      if (result.status === 401 || result.status === 403) throw new FeedbackError('Feedback needs an eligible trip and current student approval.');
      if (result.error.code === '22023') throw new FeedbackError('Check your feedback and try again.');
      if (result.error.code === '54000') throw new FeedbackError('Feedback is temporarily limited. Contact your university for help.');
      throw new FeedbackError('The result could not be confirmed. Check the latest status.', write);
    }
    return result.data;
  } catch (error) { if (error instanceof FeedbackError) throw error; throw new FeedbackError('The result could not be confirmed. Check the latest status.', write); }
}
export async function getFeedback(client: SupabaseClient, who: string, booking: string, signal: AbortSignal) {
  id(booking); return parse(await rpc(client, who, 'get_trip_feedback', { p_booking_id: booking }, signal), booking);
}
export async function submitFeedback(client: SupabaseClient, who: string, booking: string, action: FeedbackAction, signal: AbortSignal) {
  id(booking); id(action.operationId);
  const name = action.kind === 'rating' ? 'submit_rating' : 'submit_report';
  if (action.kind === 'rating' && (!Number.isInteger(action.score) || action.score < 1 || action.score > 5 || action.comment.length > 500)) throw new FeedbackError('Choose one to five stars and a short comment.');
  if (action.kind === 'report' && (!Object.hasOwn(reportCategories, action.category) || action.details.trim().length < 10 || action.details.length > 1000)) throw new FeedbackError('Choose a reason and describe what happened.');
  const args = { p_booking_id: booking, p_operation_id: action.operationId, ...(action.kind === 'rating'
    ? { p_score: action.score, p_comment: action.comment.replace(/[\r\n\t]+/g, ' ').trim() || null } : { p_category: action.category, p_details: action.details.replace(/[\r\n\t]+/g, ' ').trim() }) };
  const data = await rpc(client, who, name, args, signal, true);
  try { return parse(data, booking); } catch { throw new FeedbackError('The result could not be confirmed. Check the latest status.', true); }
}
