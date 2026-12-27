import type { Notification } from './notificationRepository';

/** A foreground session starts with a silent baseline, never replaying its inbox. */
export function createAlertFeed() {
  let seeded = false;
  const seen = new Map<string, bigint>();
  return {
    accept(items: Notification[], now = Date.now()) {
      const fresh: Notification[] = [];
      for (const item of items) {
        const revision = BigInt(item.revision), previous = seen.get(item.id);
        if (previous !== undefined && revision <= previous) continue;
        seen.delete(item.id); seen.set(item.id, revision);
        const age = now - Date.parse(item.createdAt);
        if (seeded && !item.readAt && item.type !== 'incoming_call' && age >= -5000 && age <= 60000) fresh.push(item);
      }
      while (seen.size > 100) seen.delete(seen.keys().next().value!);
      seeded = true;
      return fresh.reverse();
    },
  };
}

export function allowsActivityAlert(path: string, item?: Notification) {
  if (path.startsWith('/chat/')) return !item || path !== '/chat/' + item.bookingId;
  return ['/home', '/requests', '/account', '/inbox', '/rides/find', '/rides/trips'].includes(path) || /^\/rides\/[0-9a-f-]{36}$/i.test(path);
}
