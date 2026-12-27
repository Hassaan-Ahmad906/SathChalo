import type { RealtimeChannel, SupabaseClient } from '@supabase/supabase-js';

type Listener = { refresh: () => void; status: (connected: boolean) => void; event: 'refresh' | 'location' };
type Feed = { listeners: Set<Listener>; channel: RealtimeChannel; connected: boolean; stopped: boolean };
const clients = new WeakMap<SupabaseClient, Map<string, Feed>>();

// One authorized owner channel shared by foreground call/chat/notification
// consumers. Joining another object for the same topic can evict the first.
export function subscribePrivateRefresh(client: SupabaseClient, who: string, refresh: () => void, status: (connected: boolean) => void = () => {}, event: 'refresh' | 'location' = 'refresh') {
  let feeds = clients.get(client);
  if (!feeds) { feeds = new Map(); clients.set(client, feeds); }
  let feed = feeds.get(who);
  const listener = { refresh, status, event };
  if (!feed) {
    const channel = client.channel('sathchalo:user:' + who, { config: { private: true } });
    feed = { listeners: new Set(), channel, connected: false, stopped: false };
    feeds.set(who, feed); const current = feed;
    channel.on('broadcast', { event: 'refresh' }, () => {
      if (!current.stopped) current.listeners.forEach(l => { if (l.event === 'refresh') l.refresh(); });
    });
    channel.on('broadcast', { event: 'location' }, () => {
      if (!current.stopped) current.listeners.forEach(l => { if (l.event === 'location') l.refresh(); });
    });
    void client.auth.getSession().then(async result => {
      if (current.stopped || result.error || result.data.session?.user.id !== who) return;
      await client.realtime.setAuth();
      if (current.stopped) return;
      channel.subscribe(state => {
        if (current.stopped) return;
        current.connected = state === 'SUBSCRIBED';
        current.listeners.forEach(l => { l.status(current.connected); if (current.connected) l.refresh(); });
      });
    }).catch(() => { if (!current.stopped) current.listeners.forEach(l => l.status(false)); });
  }
  feed.listeners.add(listener); status(feed.connected);
  const owned = feed;
  return () => {
    owned.listeners.delete(listener);
    if (!owned.listeners.size && !owned.stopped) {
      owned.stopped = true; feeds.delete(who); void client.removeChannel(owned.channel);
    }
  };
}
