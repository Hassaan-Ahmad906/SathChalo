import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, AppState, FlatList, Platform, Pressable, StyleSheet, View } from 'react-native';
import { Redirect, useFocusEffect, useRouter } from 'expo-router';
import type { SupabaseClient } from '@supabase/supabase-js';
import Bell from 'lucide-react-native/icons/bell';
import MessageCircle from 'lucide-react-native/icons/message-circle';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import RefreshCw from 'lucide-react-native/icons/refresh-cw';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { IconButton } from '@/components/IconButton';
import { FormCard } from '@/components/FormCard';
import { Screen } from '@/components/Screen';
import { useAuth } from '@/features/auth/AuthProvider';
import { useTheme } from '@/theme/ThemeProvider';
import { elevation } from '@/theme/elevation';
import { listNotifications, readNotification, notificationTitles, NotificationError, type Notification } from './notificationRepository';

export function NotificationScreen() {
  const { ready, account, client } = useAuth();
  if (!ready) return <Screen title="Notifications"><ActivityIndicator accessibilityLabel="Loading account" /></Screen>;
  if (!account) return <Redirect href="/sign-in" />;
  if (!client) return <Screen title="Notifications"><AppText>Updates are temporarily unavailable.</AppText></Screen>;
  return <NotificationContent key={account.id} client={client} who={account.id} />;
}
function NotificationContent({ client, who }: { client: SupabaseClient; who: string }) {
  const router = useRouter(), { colors } = useTheme();
  const [items, setItems] = useState<Notification[] | null>(null), [unread, setUnread] = useState(0), [more, setMore] = useState(false);
  const [loading, setLoading] = useState(true), [notice, setNotice] = useState(''), [opening, setOpening] = useState(false);
  const pageCount = useRef(1), refreshRef = useRef<() => void>(() => {}), generation = useRef(0), openingRef = useRef(false), actionAbort = useRef<AbortController | null>(null);
  useFocusEffect(useCallback(() => {
    let stopCurrent = () => {};
    function start() {
      stopCurrent(); const version = ++generation.current;
      let stopped = false, fetching = false, queued = false, controller: AbortController | null = null;
      const current = () => !stopped && generation.current === version;
      const channel = client.channel('sathchalo:user:' + who, { config: { private: true } });
      const refresh = async () => {
        if (!current()) return; if (fetching) { queued = true; return; }
        fetching = true; setLoading(true); controller = new AbortController(); const signal = controller.signal, timeout = setTimeout(() => controller?.abort(), 15000);
        try {
          const all: Notification[] = []; let hasMore = false, count = 0;
          for (let page = 0; page < Math.min(4, pageCount.current); page++) {
            const result = await listNotifications(client, who, signal, all.at(-1));
            if (result.items.some(n => all.some(old => old.id === n.id))) throw new NotificationError('Updates changed. Please refresh.');
            all.push(...result.items); hasMore = result.hasMore; count = result.unread; if (!hasMore) break;
          }
          if (current()) { setItems(all); setMore(hasMore && pageCount.current < 4); setUnread(count); setNotice(''); }
        } catch (error) { if (current()) { setItems(null); setNotice(error instanceof NotificationError ? error.message : 'Updates could not be loaded. Please refresh.'); } }
        finally { clearTimeout(timeout); fetching = false; if (current()) { setLoading(false); if (queued) { queued = false; void refresh(); } } }
      };
      refreshRef.current = () => { void refresh(); }; setItems(null); void refresh();
      channel.on('broadcast', { event: 'refresh' }, () => { void refresh(); });
      void client.auth.getSession().then(async result => { if (!current() || result.error || result.data.session?.user.id !== who) return; await client.realtime.setAuth(); if (current()) channel.subscribe(status => { if (current() && status === 'SUBSCRIBED') void refresh(); }); }).catch(() => {});
      const timer = setInterval(() => { void refresh(); }, 15000);
      stopCurrent = () => { stopped = true; generation.current++; controller?.abort(); actionAbort.current?.abort(); openingRef.current = false; setOpening(false); clearInterval(timer); void client.removeChannel(channel); setItems(null); refreshRef.current = () => {}; };
    }
    start(); const listener = AppState.addEventListener('change', state => { if (state === 'active') start(); else stopCurrent(); });
    const visibility = () => { if (document.visibilityState === 'visible') start(); else stopCurrent(); }, hide = () => stopCurrent();
    if (Platform.OS === 'web') { document.addEventListener('visibilitychange', visibility); window.addEventListener('pagehide', hide); }
    return () => { stopCurrent(); listener.remove(); if (Platform.OS === 'web') { document.removeEventListener('visibilitychange', visibility); window.removeEventListener('pagehide', hide); } };
  }, [client, who]));
  async function open(item: Notification) {
    if (openingRef.current) return; openingRef.current = true; setOpening(true);
    const version = generation.current, controller = new AbortController(); actionAbort.current = controller;
    const timer = setTimeout(() => controller.abort(), 5000); let denied = false;
    try { await readNotification(client, who, item, controller.signal); }
    catch (error) { if (error instanceof NotificationError && ['AUTH', '42501'].includes(error.code ?? '')) denied = true; }
    finally { clearTimeout(timer); }
    if (generation.current !== version) return;
    openingRef.current = false; setOpening(false); actionAbort.current = null;
    if (denied) { setItems(null); setNotice('This update is unavailable. Check Requests or refresh.'); return; }
    // An acknowledgment timeout must not block opening independently authorized
    // content. The expected revision prevents stale clicks hiding newer alerts.
    if (item.type === 'message_received') router.push({ pathname: '/chat/[booking]', params: { booking: item.bookingId } });
    else router.push({ pathname: '/rides/[id]', params: { id: item.rideId, booking: item.bookingId } });
  }
  return <Screen title="Notifications" testID="screen-notifications" scrollable={false} onBack={() => router.dismissTo('/home')} footer={more ? <Button label="Earlier updates" kind="secondary" disabled={loading || opening} onPress={() => { pageCount.current = Math.min(4, pageCount.current + 1); refreshRef.current(); }} /> : undefined}>
    <View style={styles.header}><AppText tone="muted" style={styles.fill}>{loading ? 'Checking updates…' : !items ? 'Updates unavailable' : unread ? unread + ' unread' : 'You’re up to date'}</AppText><IconButton icon={RefreshCw} label="Refresh notifications" disabled={loading} onPress={() => refreshRef.current()} /></View>
    {!!notice && <View style={styles.header}><AppText accessibilityRole="alert" tone="red">{notice}</AppText></View>}
    <FlatList data={items ?? []} keyExtractor={item => item.id} showsVerticalScrollIndicator={false} contentContainerStyle={styles.list}
      ListEmptyComponent={loading && !items ? <ActivityIndicator accessibilityLabel="Loading notifications" color={colors.brand} /> : items ? <FormCard><Bell size={32} color={colors.brandDark} aria-hidden /><AppText variant="heading">All caught up</AppText><AppText tone="muted">Booking and message updates will appear here.</AppText></FormCard> : <Button label="Check approval requests" kind="secondary" onPress={() => router.push('/requests')} />}
      renderItem={({ item }) => { const Icon = item.type === 'message_received' ? MessageCircle : Bell;
        return <Pressable accessibilityRole="button" accessibilityLabel={notificationTitles[item.type] + (item.readAt ? '' : ', unread')} disabled={opening} onPress={() => void open(item)} style={({ pressed }) => [styles.item, elevation.card, { backgroundColor: colors.surface, borderColor: colors.line, opacity: pressed ? 0.75 : 1 }]}>
          <View style={styles.icon}><Icon size={24} color={colors.brandDark} aria-hidden /></View><View style={styles.fill}><AppText variant="label">{notificationTitles[item.type]}</AppText><AppText tone="muted">{new Date(item.createdAt).toLocaleString('en-PK', { timeZone: 'Asia/Karachi', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}</AppText></View>
          {!item.readAt && <View style={[styles.dot, { backgroundColor: colors.brand }]} />}<ChevronRight size={20} color={colors.muted} aria-hidden />
        </Pressable>;
      }} />
  </Screen>;
}
const styles = StyleSheet.create({ fill: { flex: 1, minWidth: 0, gap: 4 }, header: { paddingHorizontal: 24, flexDirection: 'row', alignItems: 'center', gap: 8, paddingBottom: 12 },
  list: { paddingHorizontal: 24, paddingBottom: 24, gap: 16 }, item: { minHeight: 88, borderWidth: 1, borderRadius: 20, padding: 16, flexDirection: 'row', gap: 12, alignItems: 'center' },
  icon: { width: 24, height: 48, alignItems: 'center', justifyContent: 'center' }, dot: { width: 8, height: 8, borderRadius: 4 },
});
