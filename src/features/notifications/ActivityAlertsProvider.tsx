import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState, Platform, Pressable, StyleSheet, View } from 'react-native';
import { usePathname, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { SupabaseClient } from '@supabase/supabase-js';
import Bell from 'lucide-react-native/icons/bell';
import MessageCircle from 'lucide-react-native/icons/message-circle';
import X from 'lucide-react-native/icons/x';
import { AppText } from '@/components/AppText';
import { IconButton } from '@/components/IconButton';
import { MotionView } from '@/components/MotionView';
import { useAuth } from '@/features/auth/AuthProvider';
import { useCalls } from '@/features/calls/CallProvider';
import { subscribePrivateRefresh } from '@/lib/supabase/privateRefresh';
import { useTheme } from '@/theme/ThemeProvider';
import { elevation } from '@/theme/elevation';
import { allowsActivityAlert, createAlertFeed } from './alertFeed';
import { listNotifications, NotificationError, notificationTitles, readNotification, type Notification } from './notificationRepository';

export function ActivityAlertsProvider({ children }: { children: ReactNode }) {
  const { client, account, ready } = useAuth();
  return <>{children}{ready && client && account && <Alerts key={account.id} client={client} who={account.id} />}</>;
}
function Alerts({ client, who }: { client: SupabaseClient; who: string }) {
  const path = usePathname(), router = useRouter(), { overlayVisible } = useCalls(), { colors } = useTheme(), insets = useSafeAreaInsets();
  const [queue, setQueue] = useState<Notification[]>([]), [opening, setOpening] = useState(false);
  const location = useRef({ path, overlayVisible });
  const generation = useRef(0), refreshRef = useRef(() => {}), actionAbort = useRef<AbortController | null>(null), openingRef = useRef(false);
  useEffect(() => {
    location.current = { path, overlayVisible };
    // Drop displaced banners after navigation commits; render hides them immediately.
    const timer = setTimeout(() => { setQueue(old => overlayVisible ? [] : old.filter(item => allowsActivityAlert(path, item))); if (!overlayVisible) refreshRef.current(); }, 0);
    return () => clearTimeout(timer);
  }, [path, overlayVisible]);
  useEffect(() => {
    let stop = () => {};
    const start = () => {
      stop(); const epoch = ++generation.current, feed = createAlertFeed();
      let stopped = false, fetching = false, queued = false, denied = false, lastRead = 0;
      let controller: AbortController | null = null, scheduled: ReturnType<typeof setTimeout> | undefined;
      const current = () => !stopped && generation.current === epoch;
      const refresh = async () => {
        if (!current() || denied) return;
        if (fetching) { queued = true; return; }
        fetching = true; lastRead = Date.now(); controller = new AbortController();
        const timeout = setTimeout(() => controller?.abort(), 10000);
        try {
          const result = await listNotifications(client, who, controller.signal);
          if (!current()) return;
          const arrivals = feed.accept(result.items).filter(item => !location.current.overlayVisible && allowsActivityAlert(location.current.path, item));
          setQueue(old => [...old.filter(item => Date.now() - Date.parse(item.createdAt) <= 60000 && !result.items.some(next => next.id === item.id && next.readAt) && !arrivals.some(next => next.id === item.id)), ...arrivals].slice(0, 3));
        } catch (error) {
          if (current()) { setQueue([]); if (error instanceof NotificationError && ['AUTH', '42501'].includes(error.code ?? '')) denied = true; }
        } finally { clearTimeout(timeout); fetching = false; if (current() && queued) { queued = false; schedule(); } }
      };
      const schedule = () => { if (!current() || denied || scheduled) return; scheduled = setTimeout(() => { scheduled = undefined; void refresh(); }, Math.max(0, 2000 - (Date.now() - lastRead))); };
      refreshRef.current = () => { denied = false; schedule(); };
      const unsubscribe = subscribePrivateRefresh(client, who, schedule), poll = setInterval(schedule, 15000);
      void refresh();
      stop = () => { stopped = true; generation.current++; controller?.abort(); actionAbort.current?.abort(); actionAbort.current = null; openingRef.current = false; setOpening(false); setQueue([]); clearTimeout(scheduled); clearInterval(poll); unsubscribe(); refreshRef.current = () => {}; };
    };
    const visible = () => AppState.currentState !== 'background' && AppState.currentState !== 'inactive' && (Platform.OS !== 'web' || document.visibilityState === 'visible');
    if (visible()) start();
    const app = AppState.addEventListener('change', () => { if (visible()) start(); else stop(); });
    const visibility = () => { if (visible()) start(); else stop(); }, hide = () => stop();
    if (Platform.OS === 'web') { document.addEventListener('visibilitychange', visibility); window.addEventListener('pagehide', hide); }
    return () => { stop(); app.remove(); if (Platform.OS === 'web') { document.removeEventListener('visibilitychange', visibility); window.removeEventListener('pagehide', hide); } };
  }, [client, who]);
  const item = queue[0];
  useEffect(() => { if (!item || opening) return; const timer = setTimeout(() => setQueue(old => old.slice(1)), 6000); return () => clearTimeout(timer); }, [item, opening]);
  async function open(selected: Notification) {
    if (openingRef.current) return; openingRef.current = true; setOpening(true);
    const epoch = generation.current, controller = new AbortController(); actionAbort.current = controller;
    const timeout = setTimeout(() => controller.abort(), 5000); let denied = false;
    try { await readNotification(client, who, selected, controller.signal); }
    catch (error) { denied = error instanceof NotificationError && ['AUTH', '42501'].includes(error.code ?? ''); }
    finally { clearTimeout(timeout); }
    if (epoch !== generation.current) return;
    actionAbort.current = null; openingRef.current = false; setOpening(false); setQueue([]);
    if (denied || location.current.overlayVisible || !allowsActivityAlert(location.current.path, selected)) return;
    if (selected.type === 'message_received') router.push({ pathname: '/chat/[booking]', params: { booking: selected.bookingId } });
    else router.push({ pathname: '/rides/[id]', params: { id: selected.rideId, booking: selected.bookingId } });
  }
  if (!item || overlayVisible || !allowsActivityAlert(path, item)) return null;
  const Icon = item.type === 'message_received' ? MessageCircle : Bell;
  return <View pointerEvents="box-none" style={[styles.position, { top: insets.top + 8 }]}>
    <MotionView key={item.id + ':' + item.revision} style={[styles.banner, elevation.card, { backgroundColor: colors.surface, borderColor: colors.line }]}>
      <Pressable accessibilityRole="button" accessibilityLabel={'Open ' + notificationTitles[item.type].toLowerCase()} disabled={opening} onPress={() => void open(item)} style={({ pressed }) => [styles.content, { opacity: pressed ? 0.7 : 1 }]}>
        <View style={[styles.icon, { backgroundColor: colors.tint }]}><Icon size={22} color={colors.brandDark} aria-hidden /></View>
        <View style={styles.copy} accessibilityLiveRegion="polite"><AppText variant="label">{notificationTitles[item.type]}</AppText><AppText variant="caption" tone="muted">{opening ? 'Opening…' : item.type === 'message_received' ? 'Open conversation' : 'View update'}</AppText></View>
      </Pressable>
      <IconButton icon={X} label="Dismiss update" disabled={opening} onPress={() => setQueue(old => old.slice(1))} />
    </MotionView>
  </View>;
}
const styles = StyleSheet.create({ position: { position: 'absolute', left: 12, right: 12, zIndex: 50 }, banner: { flexDirection: 'row', alignItems: 'center', borderRadius: 20, borderWidth: 1, padding: 4 }, content: { flex: 1, minWidth: 0, minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 8 }, icon: { width: 40, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center' }, copy: { flex: 1, minWidth: 0, gap: 2 } });
