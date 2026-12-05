import type { SupabaseClient } from '@supabase/supabase-js';

export type ChatContext = { bookingId: string; rideId: string; origin: string; destination: string; role: 'driver' | 'passenger'; displayName: string;
  canSend: boolean; blockedByYou: boolean; blocked: boolean; reason: 'ready' | 'blocked' | 'closed' | 'driving' | 'approval';
  lastSeq: string; readSeq: string; unread: number; lastBody: string | null; lastAt: string | null };
export type Message = { id: string; seq: string; clientId: string | null; mine: boolean; body: string; createdAt: string };
export type ChatOperation = { kind: 'send'; id: string; body: string } | { kind: 'block'; id: string; blocked: boolean };
export class ChatError extends Error { constructor(message: string, public uncertain = false, public code?: string) { super(message); } }
const invalid = () => new ChatError('Messages could not be checked. Please refresh.');
const uuid = (v: unknown): v is string => typeof v === 'string' && /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(v);
function id(v: unknown): string { if (!uuid(v)) throw invalid(); return v; }
function object(v: unknown): Record<string, unknown> { if (!v || typeof v !== 'object' || Array.isArray(v)) throw invalid(); return v as Record<string, unknown>; }
function text(v: unknown, max: number, empty = false): string { if (typeof v !== 'string' || (!empty && !v.trim()) || [...v].length > max || /[\x00-\x08\x0b-\x1f\x7f]/.test(v)) throw invalid(); return v; }
function bool(v: unknown): boolean { if (typeof v !== 'boolean') throw invalid(); return v; }
function date(v: unknown): string { if (typeof v !== 'string' || v.length > 40 || !Number.isFinite(Date.parse(v))) throw invalid(); return v; }
export function sequence(v: unknown): string { if (typeof v !== 'string' || !/^(0|[1-9][0-9]{0,18})$/.test(v) || BigInt(v) > 9223372036854775807n) throw invalid(); return v; }
function context(v: unknown): ChatContext {
  const r = object(v);
  if (!['driver', 'passenger'].includes(r.role as string) || !['ready', 'blocked', 'closed', 'driving', 'approval'].includes(r.reason as string)
    || !Number.isInteger(r.unread) || (r.unread as number) < 0 || (r.unread as number) > 200) throw invalid();
  const result = { bookingId: id(r.bookingId), rideId: id(r.rideId), origin: text(r.origin, 120), destination: text(r.destination, 120),
    role: r.role as ChatContext['role'], displayName: text(r.displayName, 120), canSend: bool(r.canSend), blockedByYou: bool(r.blockedByYou), blocked: bool(r.blocked),
    reason: r.reason as ChatContext['reason'], lastSeq: sequence(r.lastSeq), readSeq: sequence(r.readSeq), unread: r.unread as number,
    lastBody: r.lastBody === null ? null : text(r.lastBody, 140, true), lastAt: r.lastAt === null ? null : date(r.lastAt) };
  if (BigInt(result.readSeq) > BigInt(result.lastSeq) || result.canSend !== (result.reason === 'ready') || (result.canSend && result.blocked)
    || (result.blockedByYou && !result.blocked)) throw invalid();
  return result;
}
function message(v: unknown): Message { const r = object(v); const mine = bool(r.mine); if (!mine && r.clientId !== null) throw invalid();
  const seq = sequence(r.seq); if (seq === '0') throw invalid();
  return { id: id(r.id), seq, clientId: r.clientId === null ? null : id(r.clientId), mine, body: text(r.body, 2000), createdAt: date(r.createdAt) }; }
async function rpc(client: SupabaseClient, who: string, name: string, args: Record<string, unknown>, signal: AbortSignal, write = false): Promise<unknown> {
  const session = await client.auth.getSession();
  if (signal.aborted || session.error || session.data.session?.user.id !== who) throw new ChatError('Sign in again to view messages.', false, 'AUTH');
  try {
    const result = await client.rpc(name, args).abortSignal(signal);
    if (result.error) {
      const safe: Record<string, string> = { '42501': 'This conversation is unavailable. Check your approval in Requests.', '22023': 'Check your message and try again.',
        '23505': 'This action changed. Refresh before continuing.', '54000': 'The chat allowance was reached. Please wait before trying again.' };
      const rolledBack = result.status < 500 || (result.status === 500 && result.error.code === '54000');
      const known = safe[result.error.code];
      if (rolledBack && known) throw new ChatError(known, false, result.error.code);
      throw new ChatError(write ? 'The result is unconfirmed. Check messages before sending again.' : 'Check your connection and refresh messages.', write);
    }
    return result.data;
  } catch (error) { if (error instanceof ChatError) throw error; throw new ChatError(write ? 'The result is unconfirmed. Check messages before sending again.' : 'Check your connection and refresh messages.', write); }
}
export async function listChats(client: SupabaseClient, who: string, signal: AbortSignal): Promise<ChatContext[]> {
  const result = await rpc(client, who, 'list_my_chats', { p_limit: 50 }, signal);
  if (!Array.isArray(result) || result.length > 50) throw invalid(); const chats = result.map(context);
  if (new Set(chats.map(c => c.bookingId)).size !== chats.length) throw invalid(); return chats;
}
export async function loadConversation(client: SupabaseClient, who: string, booking: string, signal: AbortSignal): Promise<{ context: ChatContext; messages: Message[] }> {
  id(booking); let after = '0', latest: ChatContext | null = null; const messages: Message[] = [];
  for (let page = 0; page < 5; page++) {
    const r = object(await rpc(client, who, 'list_chat_messages', { p_booking_id: booking, p_after_seq: after, p_limit: 50 }, signal));
    latest = context(r.context); if (latest.bookingId !== booking || !Array.isArray(r.messages) || r.messages.length > 50) throw invalid();
    for (const item of r.messages) { const m = message(item); if (BigInt(m.seq) <= BigInt(after) || messages.some(v => v.id === m.id)) throw invalid(); messages.push(m); after = m.seq; }
    if (messages.length > 200 || (bool(r.hasMore) && r.messages.length === 0)) throw invalid();
    if (!r.hasMore) return { context: latest, messages };
  }
  throw invalid();
}
export async function sendMessage(client: SupabaseClient, who: string, booking: string, operation: Extract<ChatOperation, { kind: 'send' }>, signal: AbortSignal): Promise<Message> {
  id(booking); id(operation.id); text(operation.body, 2000);
  const value = await rpc(client, who, 'send_chat_message', { p_booking_id: booking, p_client_id: operation.id, p_body: operation.body }, signal, true);
  try { const result = message(value); if (!result.mine || result.clientId !== operation.id || result.body !== operation.body.replace(/^ +| +$/g, '')) throw invalid(); return result; }
  catch { throw new ChatError('The send result is unconfirmed. Check messages before sending again.', true); }
}
export async function markRead(client: SupabaseClient, who: string, booking: string, seq: string, signal: AbortSignal) {
  id(booking); sequence(seq); const result = context(await rpc(client, who, 'mark_chat_read', { p_booking_id: booking, p_through_seq: seq }, signal));
  if (result.bookingId !== booking) throw invalid(); return result;
}
export async function setBlock(client: SupabaseClient, who: string, booking: string, operation: Extract<ChatOperation, { kind: 'block' }>, signal: AbortSignal) {
  id(booking); id(operation.id); bool(operation.blocked);
  const value = await rpc(client, who, 'set_chat_block', { p_booking_id: booking, p_operation_id: operation.id, p_blocked: operation.blocked }, signal, true);
  try { const r = object(value); if (r.operationId !== operation.id || r.bookingId !== booking) throw invalid(); return bool(r.blocked); }
  catch { throw new ChatError('The block setting is unconfirmed. Refresh to check it.', true); }
}
