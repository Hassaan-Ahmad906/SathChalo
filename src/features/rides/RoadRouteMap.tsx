import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, AppState, Linking, Platform, Pressable, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import type { SupabaseClient } from '@supabase/supabase-js';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { MapCanvas, type MapMarker } from './MapCanvas';
import { requestRoadRoute, routeSummary, type RoadRoute, type RoutingMode } from './roadRouting';
import type { PublicPoint } from './mapConfig';
type Props = { client: SupabaseClient; accountId: string; points: PublicPoint[]; overviewPoints?: PublicPoint[]; mode?: RoutingMode; onMode?: (mode: RoutingMode) => void; markers?: MapMarker[]; center?: PublicPoint; directionsLabel?: string };
export function RoadRouteMap({ client, accountId, points, overviewPoints, mode = 'fastest', onMode, markers, center, directionsLabel }: Props) {
  const [route, setRoute] = useState<(RoadRoute & { signature: string }) | null>(null), [busy, setBusy] = useState(false), [notice, setNotice] = useState('');
  const abort = useRef<AbortController | null>(null), cache = useRef(new Map<string, { at: number; route: RoadRoute }>());
  const signature = JSON.stringify({ points, mode }), shown = route?.signature === signature ? route : null;
  const cancel = useCallback(() => { abort.current?.abort(); abort.current = null; setRoute(null); setBusy(false); setNotice(''); }, []);
  useFocusEffect(useCallback(() => cancel, [cancel]));
  useEffect(() => { queueMicrotask(cancel); }, [signature, cancel]);
  useEffect(() => { const sub = AppState.addEventListener('change', state => { if (state !== 'active') cancel(); }); return () => sub.remove(); }, [cancel]);
  async function calculate() {
    if (abort.current || points.length < 2) return;
    const key = Platform.OS === 'web' ? process.env.EXPO_PUBLIC_MAPTILER_WEB_API_KEY : process.env.EXPO_PUBLIC_MAPTILER_API_KEY;
    if (!key) { setNotice(Platform.OS === 'web' ? 'Road directions are available in the Android app. You can still explore this map.' : 'Directions are unavailable. Your landmark list is ready.'); return; }
    const hit = cache.current.get(signature); if (hit && Date.now() - hit.at < 900000) { setRoute({ ...hit.route, signature }); setNotice(''); return; }
    const controller = new AbortController(); abort.current = controller; setBusy(true); setNotice(''); setRoute(null);
    const timer = setTimeout(() => controller.abort(), 15000);
    try {
      const session = await client.auth.getSession(); if (session.error || session.data.session?.user.id !== accountId || controller.signal.aborted) throw new Error();
      const budget = await client.rpc('reserve_map_route').abortSignal(controller.signal);
      if (budget.error || budget.data !== true) throw new Error('Directions are temporarily unavailable.');
      const result = await requestRoadRoute(points, mode, key, controller.signal, Platform.OS !== 'web');
      if (abort.current === controller && !controller.signal.aborted) { if (cache.current.size >= 12) cache.current.delete(cache.current.keys().next().value!); cache.current.set(signature, { at: Date.now(), route: result }); setRoute({ ...result, signature }); }
    } catch { if (abort.current === controller) setNotice('Directions are temporarily unavailable. Your meeting points are still available.'); }
    finally { clearTimeout(timer); if (abort.current === controller) { abort.current = null; setBusy(false); } }
  }
  return <View style={{ gap: 12 }}>
    <MapCanvas points={overviewPoints ?? points} route={shown?.points} markers={markers} center={center} />
    {points.length >= 2 && <>
      {onMode && <View style={{ flexDirection: 'row', gap: 12 }}><View style={{ flex: 1 }}><Button label="Fastest" kind={mode === 'fastest' ? 'primary' : 'secondary'} disabled={busy} onPress={() => onMode('fastest')} /></View><View style={{ flex: 1 }}><Button label="Shortest" kind={mode === 'shortest' ? 'primary' : 'secondary'} disabled={busy} onPress={() => onMode('shortest')} /></View></View>}
      <Button label={busy ? 'Finding route…' : directionsLabel ?? 'Show road route'} kind="secondary" disabled={busy} onPress={() => void calculate()} />
    </>}
    {busy && <ActivityIndicator accessibilityLabel="Finding road route" />}
    {shown && <><AppText variant="label" tone="brandDark">{routeSummary(shown)}</AppText><AppText variant="caption" tone="muted">{shown.mode === 'shortest' ? 'Shortest distance' : 'Fastest estimate'} · no live traffic.</AppText><Pressable accessibilityRole="link" accessibilityLabel="MapTiler directions attribution" style={{ minHeight: 48, justifyContent: 'center' }} onPress={() => void Linking.openURL('https://www.maptiler.com/copyright/').catch(() => {})}><AppText variant="caption" tone="muted">Directions © MapTiler · © OpenStreetMap.</AppText></Pressable></>}
    {!!notice && <AppText tone="muted" accessibilityRole="alert">{notice}</AppText>}
  </View>;
}
