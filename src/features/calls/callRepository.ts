import type { SupabaseClient } from '@supabase/supabase-js';

export type CallKind = 'voice' | 'video';
export type CallStatus = 'ringing' | 'accepted' | 'declined' | 'cancelled' | 'missed' | 'ended' | 'revoked';
export type Call = { callId: string; bookingId: string; kind: CallKind; status: CallStatus; incoming: boolean; displayName: string;
  createdAt: string; deadline: string; acceptedAt: string | null; endedAt: string | null; endReason: string | null;
  serverTime: string; connectedAt: string | null; route: { origin: string; destination: string; departureAt: string } | null };
export type CallAction = { action: 'request'; operationId: string; bookingId: string; kind: CallKind }
  | { action: 'respond'; operationId: string; callId: string; accept: boolean }
  | { action: 'end'; operationId: string; callId: string };
export type Admission = { callId: string; url: string; token: string; expiresAt: string };
export class CallError extends Error { constructor(message: string, public uncertain = false, public denied = false) { super(message); } }
export function callSecondsRemaining(current: Call, elapsedMs = 0): number {
  // Match the server's cleanup headroom, using its clock and local monotonic
  // elapsed time rather than the phone's wall clock.
  const cutoff = Date.parse(current.deadline) - (current.status === 'accepted' ? 30000 : 0);
  return Math.max(0, Math.ceil((cutoff - Date.parse(current.serverTime) - Math.max(0, elapsedMs)) / 1000));
}
const invalid = () => new CallError('The call could not be checked. Please refresh.');
export function callId(value: unknown): string {
  if (typeof value !== 'string' || !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(value)) throw invalid();
  return value;
}
function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw invalid();
  return value as Record<string, unknown>;
}
function date(value: unknown): string {
  if (typeof value !== 'string' || value.length > 40 || !Number.isFinite(Date.parse(value))) throw invalid();
  return value;
}
function label(value: unknown): string {
  if (typeof value !== 'string' || !value.trim() || value.length > 120 || /[\x00-\x1f]/.test(value)) throw invalid(); return value;
}
function call(value: unknown): Call {
  const r = record(value);
  if (!['voice', 'video'].includes(r.kind as string)
    || !['ringing', 'accepted', 'declined', 'cancelled', 'missed', 'ended', 'revoked'].includes(r.status as string)
    || typeof r.incoming !== 'boolean' || typeof r.displayName !== 'string' || !r.displayName.trim() || r.displayName.length > 120
    || /[\x00-\x1f]/.test(r.displayName) || (r.endReason !== null && !['declined', 'cancelled', 'timeout', 'limit', 'ended', 'eligibility', 'unavailable'].includes(r.endReason as string))) throw invalid();
  const route = r.route === null ? null : record(r.route);
  const result: Call = { callId: callId(r.callId), bookingId: callId(r.bookingId), kind: r.kind as CallKind, status: r.status as CallStatus,
    incoming: r.incoming, displayName: r.displayName, createdAt: date(r.createdAt), deadline: date(r.deadline),
    acceptedAt: r.acceptedAt === null ? null : date(r.acceptedAt), endedAt: r.endedAt === null ? null : date(r.endedAt),
    endReason: r.endReason as string | null, serverTime: date(r.serverTime), connectedAt: r.connectedAt === null ? null : date(r.connectedAt),
    route: route === null ? null : { origin: label(route.origin), destination: label(route.destination), departureAt: date(route.departureAt) } };
  if ((result.status === 'ringing' || result.status === 'accepted') !== (result.endedAt === null)
    || (result.status === 'accepted' && result.acceptedAt === null)
    || Date.parse(result.deadline) <= Date.parse(result.createdAt)
    || (result.status === 'ringing' && Date.parse(result.deadline) - Date.parse(result.createdAt) > 20000)
    || (result.status === 'accepted' && Date.parse(result.deadline) - Date.parse(result.acceptedAt!) > 300000)) throw invalid();
  return result;
}
async function session(client: SupabaseClient, who: string, signal: AbortSignal) {
  const result = await client.auth.getSession();
  if (signal.aborted || result.error || result.data.session?.user.id !== who) throw new CallError('Sign in again to continue.', false, true);
  return result.data.session;
}
async function rpc(client: SupabaseClient, who: string, name: string, args: Record<string, unknown>, signal: AbortSignal) {
  await session(client, who, signal);
  try {
    const result = await client.rpc(name, args).abortSignal(signal);
    if (result.error) throw new CallError('Calling is unavailable for this account.', false, result.error.code === '42501');
    return result.data as unknown;
  } catch (error) { if (error instanceof CallError) throw error; throw invalid(); }
}
export async function listCalls(client: SupabaseClient, who: string, active: boolean, signal: AbortSignal): Promise<Call[]> {
  const result = await rpc(client, who, 'list_my_calls', { p_active_only: active, p_limit: 25 }, signal);
  if (!Array.isArray(result) || result.length > 25) throw invalid();
  const calls = result.map(call); if (new Set(calls.map(c => c.callId)).size !== calls.length) throw invalid(); return calls;
}
export async function callSetup(client: SupabaseClient, who: string, booking: string, signal: AbortSignal) {
  const result = record(await rpc(client, who, 'get_call_setup', { p_booking_id: callId(booking) }, signal));
  if (typeof result.canTry !== 'boolean') throw invalid(); return result.canTry;
}
async function invoke(client: SupabaseClient, who: string, body: CallAction | { action: 'join'; callId: string }, signal: AbortSignal, write: boolean) {
  const current = await session(client, who, signal);
  try {
    const result = await client.functions.invoke('call-session', { body, signal, headers: { Authorization: 'Bearer ' + current.access_token } });
    if (result.error) {
      const response = result.error.context;
      const status = response instanceof Response ? response.status : 0;
      const certain = [400, 401, 403, 409, 413, 429].includes(status);
      throw new CallError(status === 429 ? 'Calling is busy. Try again shortly.' : certain ? 'This call is unavailable. Refresh and try again.'
        : write ? 'The result is unconfirmed. Check the call before retrying.' : 'The call could not connect. Try again.', write && !certain, status === 401 || status === 403);
    }
    if (signal.aborted) throw new Error('Aborted');
    return result.data as unknown;
  } catch (error) {
    if (error instanceof CallError) throw error;
    throw new CallError(write ? 'The result is unconfirmed. Check the call before retrying.' : 'The call could not connect. Try again.', write);
  }
}
export async function actOnCall(client: SupabaseClient, who: string, action: CallAction, signal: AbortSignal): Promise<Call> {
  callId(action.operationId); if (action.action === 'request') callId(action.bookingId); else callId(action.callId);
  const result = await invoke(client, who, action, signal, true);
  try {
    const r = record(result), parsed = call(r);
    if (r.operationId !== action.operationId || (action.action === 'request' ? parsed.bookingId !== action.bookingId : parsed.callId !== action.callId)) throw invalid();
    return parsed;
  } catch { throw new CallError('The result is unconfirmed. Check the call before retrying.', true); }
}
export async function resolveCall(client: SupabaseClient, who: string, operation: string, signal: AbortSignal): Promise<Call | null> {
  const result = await rpc(client, who, 'resolve_call_operation', { p_operation_id: callId(operation) }, signal);
  if (result === null) return null;
  if (record(result).operationId !== operation) throw invalid(); return call(result);
}
export async function joinCall(client: SupabaseClient, who: string, current: Call, signal: AbortSignal): Promise<Admission> {
  if (current.status !== 'accepted') throw invalid();
  const r = record(await invoke(client, who, { action: 'join', callId: callId(current.callId) }, signal, false));
  if (r.callId !== current.callId || typeof r.url !== 'string' || typeof r.token !== 'string' || r.token.length > 8192 || r.token.length < 20) throw invalid();
  const url = new URL(r.url);
  if (url.protocol !== 'wss:' || !url.hostname.endsWith('.livekit.cloud') || url.username || url.password || url.port || url.search || url.hash || url.pathname !== '/') throw invalid();
  return { callId: current.callId, url: r.url, token: r.token, expiresAt: date(r.expiresAt) };
}
