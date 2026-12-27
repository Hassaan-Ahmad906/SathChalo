import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, AppState, Linking, Pressable, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import type { SupabaseClient } from '@supabase/supabase-js';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { MapCanvas, type MapMarker } from './MapCanvas';
import { routeSummary, type RoadRoute, type RoutingMode } from './roadRouting';
import { findRoadRoute } from './mapServiceClient';
import type { PublicPoint } from './mapConfig';
import { RouteOptions } from './RouteOptions';
export type RouteCache = Map<string, { at: number; route: RoadRoute }>;
type Props = { client: SupabaseClient; accountId: string; points: PublicPoint[]; overviewPoints?: PublicPoint[]; mode?: RoutingMode; onMode?: (mode: RoutingMode) => void; markers?: MapMarker[]; center?: PublicPoint; directionsLabel?: string; automatic?: boolean; cache?: RouteCache };
export function RoadRouteMap({ client, accountId, points, overviewPoints, mode = 'fastest', onMode, markers, center, directionsLabel, automatic = true, cache: sharedCache }: Props) {
  const [localCache] = useState<RouteCache>(() => new Map()), cache = sharedCache ?? localCache;
  const [options, setOptions] = useState(false);
  const [result, setResult] = useState<{ signature: string; routes: Partial<Record<RoutingMode, RoadRoute>> } | null>(null), [busy, setBusy] = useState(false), [notice, setNotice] = useState('');
  const abort = useRef<AbortController | null>(null), signature = JSON.stringify(points);
  const routes = result?.signature === signature ? result.routes : {}, shown = routes[mode], alternative = routes[mode === 'fastest' ? 'shortest' : 'fastest'];
  const cancel = useCallback(() => { abort.current?.abort(); abort.current = null; setBusy(false); }, []);
  const calculate = useCallback(async () => {
    cancel(); const path = JSON.parse(signature) as PublicPoint[];
    if (AppState.currentState === 'background' || AppState.currentState === 'inactive' || (typeof document !== 'undefined' && document.visibilityState === 'hidden') || path.length < 2 || !path.some(p => p.latitude !== path[0]!.latitude || p.longitude !== path[0]!.longitude)) return;
    const controller = new AbortController(); abort.current = controller; setBusy(true); setNotice('');
    const timer = setTimeout(() => controller.abort(), 15000);
    const modes: RoutingMode[] = automatic ? ['fastest', 'shortest'] : [mode];
    const found: Partial<Record<RoutingMode, RoadRoute>> = {};
    try {
      await Promise.allSettled(modes.map(async preference => {
        const key = accountId + ':' + preference + ':' + signature, hit = cache.get(key);
        const route = hit && Date.now() - hit.at < 900000 ? hit.route : await findRoadRoute(client, accountId, path, preference, controller.signal);
        if (abort.current !== controller || controller.signal.aborted) return;
        if (cache.size >= 24 && !cache.has(key)) cache.delete(cache.keys().next().value!);
        cache.set(key, { at: Date.now(), route }); found[preference] = route;
      }));
      if (abort.current === controller && !controller.signal.aborted) {
        setResult({ signature, routes: found });
        if (modes.some(preference => !found[preference])) setNotice(Object.keys(found).length ? 'One route option is unavailable. Try again later.' : 'Directions are temporarily unavailable. Your meeting points are still available.');
      }
    } finally { clearTimeout(timer); if (abort.current === controller) { abort.current = null; setBusy(false); if (controller.signal.aborted) setNotice('Directions took too long. Please try again.'); } }
  }, [accountId, automatic, cache, cancel, client, signature, mode]);
  // A preference switch uses the existing comparison without another provider request.
  const calculateRef = useRef(calculate); useEffect(() => { calculateRef.current = calculate; }, [calculate]);
  useFocusEffect(useCallback(() => {
    const timer = automatic && signature !== '[]' ? setTimeout(() => void calculateRef.current(), 650) : undefined;
    return () => { clearTimeout(timer); cancel(); };
  }, [automatic, signature, cancel]));
  useEffect(() => {
    const stop = () => { if (abort.current) setNotice('Directions paused. Tap retry when ready.'); cancel(); }, sub = AppState.addEventListener('change', state => { if (state !== 'active') stop(); });
    const hide = () => { if (typeof document !== 'undefined' && document.hidden) stop(); };
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', hide);
    return () => { sub.remove(); if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', hide); };
  }, [cancel]);
  const provider = shown?.provider === 'openrouteservice' ? 'openrouteservice' : 'MapTiler';
  return <View style={{ gap: 12 }}>
    <MapCanvas pointLabels={shown || !overviewPoints ? points.map((_, i) => i === 0 ? 'A' : i === points.length - 1 ? 'B' : String(i)) : undefined} points={shown ? points : overviewPoints ?? points} route={shown?.points} alternativeRoute={alternative?.points} markers={markers} center={center} />
    {points.length >= 2 && <>
      {onMode && shown && <Button label="Route options" kind="secondary" onPress={() => setOptions(true)} />}
      {onMode && <RouteOptions open={options} close={() => setOptions(false)} routes={routes} selected={mode} onSelect={onMode} />}
      {(!automatic || !!notice) && <Button label={directionsLabel ?? 'Retry directions'} kind="secondary" disabled={busy} onPress={() => void calculate()} />}
    </>}
    {busy && <ActivityIndicator accessibilityLabel="Finding road route" />}
    {shown && <><AppText variant="label" tone="brandDark">{routeSummary(shown)}</AppText><AppText variant="caption" tone="muted">Driving estimate · no live traffic.</AppText><Pressable accessibilityRole="link" accessibilityLabel={provider + ' directions attribution'} style={{ minHeight: 48, justifyContent: 'center' }} onPress={() => void Linking.openURL(shown.provider === 'openrouteservice' ? 'https://openrouteservice.org/' : 'https://www.maptiler.com/copyright/').catch(() => {})}><AppText variant="caption" tone="muted">Directions © {provider} · © OpenStreetMap.</AppText></Pressable></>}
    {!!notice && <AppText tone="muted" accessibilityRole="alert">{notice}</AppText>}
  </View>;
}
