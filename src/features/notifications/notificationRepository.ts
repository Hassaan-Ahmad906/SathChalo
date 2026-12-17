import type { SupabaseClient } from '@supabase/supabase-js';
import { sequence } from '@/features/chat/chatRepository';
export const notificationTitles = { booking_requested: 'New seat request', booking_confirmed: 'Seat confirmed', booking_rejected: 'Seat request declined',
  booking_cancelled: 'Booking cancelled', booking_expired: 'Seat request expired', ride_cancelled: 'Ride cancelled', ride_started: 'Trip started', ride_completed: 'Trip completed', message_received: 'New message', incoming_call: 'Call update' } as const;
export type Notification = { id: string; type: keyof typeof notificationTitles; bookingId: string; rideId: string; createdAt: string; readAt: string | null; revision: string };
export type NotificationPage = { items: Notification[]; unread: number; hasMore: boolean };
export class NotificationError extends Error { constructor(message: string, public code?: string) { super(message); } }
const unavailable = () => new NotificationError('Updates could not be loaded. Please refresh.');
function object(v: unknown): Record<string, unknown> { if (!v || typeof v !== 'object' || Array.isArray(v)) throw unavailable(); return v as Record<string, unknown>; }
function id(v: unknown): string { if (typeof v !== 'string' || !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(v)) throw unavailable(); return v; }
function date(v: unknown): string { if (typeof v !== 'string' || v.length > 40 || !Number.isFinite(Date.parse(v))) throw unavailable(); return v; }
async function rpc(client: SupabaseClient, who: string, name: string, args: Record<string, unknown>, signal: AbortSignal): Promise<unknown> {
  const session = await client.auth.getSession();
  if (signal.aborted || session.error || session.data.session?.user.id !== who) throw new NotificationError('Sign in again to view updates.', 'AUTH');
  try { const r = await client.rpc(name, args).abortSignal(signal);
    if (r.error) { if (r.status === 403 || r.status === 401) throw new NotificationError('Updates need current student approval. Check Requests for your status.', '42501'); throw unavailable(); }
    return r.data;
  } catch (error) { if (error instanceof NotificationError) throw error; throw unavailable(); }
}
export async function listNotifications(client: SupabaseClient, who: string, signal: AbortSignal, before?: Pick<Notification, 'id' | 'createdAt'>): Promise<NotificationPage> {
  if (before) { id(before.id); date(before.createdAt); }
  const r = object(await rpc(client, who, 'list_my_notifications', { p_before_at: before?.createdAt ?? null, p_before_id: before?.id ?? null, p_limit: 25 }, signal));
  if (!Array.isArray(r.items) || r.items.length > 25 || typeof r.hasMore !== 'boolean' || !Number.isSafeInteger(r.unread) || (r.unread as number) < 0) throw unavailable();
  const items = r.items.map(value => { const n = object(value); if (typeof n.type !== 'string' || !Object.hasOwn(notificationTitles, n.type)) throw unavailable();
    const revision = sequence(n.revision); if (revision === '0') throw unavailable();
    return { id: id(n.id), type: n.type as Notification['type'], bookingId: id(n.bookingId), rideId: id(n.rideId), createdAt: date(n.createdAt), readAt: n.readAt === null ? null : date(n.readAt), revision }; });
  if (new Set(items.map(n => n.id)).size !== items.length || (r.hasMore && items.length === 0)) throw unavailable();
  return { items, hasMore: r.hasMore, unread: r.unread as number };
}
export async function readNotification(client: SupabaseClient, who: string, item: Notification, signal: AbortSignal) {
  id(item.id); if (sequence(item.revision) === '0') throw unavailable();
  const r = object(await rpc(client, who, 'read_notification', { p_notification_id: item.id, p_revision: item.revision }, signal));
  if (r.id !== item.id || typeof r.read !== 'boolean' || typeof r.changed !== 'boolean' || r.read === r.changed) throw unavailable();
  return { read: r.read, changed: r.changed };
}
