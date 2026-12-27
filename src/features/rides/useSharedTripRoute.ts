import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';
import { useFocusEffect } from 'expo-router';
import type { SupabaseClient } from '@supabase/supabase-js';
import { ensureSharedTripRoute, readSharedTripRoute, selectSharedTripRoute, type SharedTripRoute } from './sharedTripRouteRepository';
import type { RoutingMode } from './roadRouting';
export function useSharedTripRoute(client: SupabaseClient, who: string, ride: string, enabled: boolean, refreshKey?: string) {
  const [data, setData] = useState<SharedTripRoute | null>(null), [busy, setBusy] = useState(false), [writing, setWriting] = useState(false), [notice, setNotice] = useState('');
  const active = useRef(false), generation = useRef(0), reading = useRef<AbortController | null>(null), mutation = useRef<AbortController | null>(null), attempted = useRef(false);
  const store = useCallback((next: SharedTripRoute) => setData(old => old && old.rideId === next.rideId && old.revision > next.revision ? old : next), []);
  const refresh = useCallback(async (retry = false) => {
    if (!active.current || !enabled || reading.current || AppState.currentState !== 'active' || (Platform.OS === 'web' && document.visibilityState !== 'visible')) return;
    const controller = new AbortController(), version = generation.current; reading.current = controller; const timer = setTimeout(() => controller.abort(), 30000); setBusy(true);
    try {
      let next = await readSharedTripRoute(client, who, ride, controller.signal);
      if (!next && (!attempted.current || retry)) { attempted.current = true; const created = await ensureSharedTripRoute(client, who, ride, controller.signal); if (typeof created === 'string') { if (active.current && generation.current === version) setNotice(created === 'pending' ? 'Preparing the shared route…' : 'This ride was shared without route pins.'); } else next = created; }
      if (active.current && generation.current === version && !controller.signal.aborted) { if (next) { store(next); setNotice(''); } else setData(null); }
    } catch (error) { if (active.current && generation.current === version) { setData(null); setNotice(error instanceof Error ? error.message : 'The shared route is unavailable.'); } }
    finally { clearTimeout(timer); if (reading.current === controller) { reading.current = null; setBusy(false); } }
  }, [client, who, ride, enabled, store]);
  useFocusEffect(useCallback(() => {
    active.current = true; attempted.current = false;
    const hide = () => { generation.current++; reading.current?.abort(); reading.current = null; mutation.current?.abort(); mutation.current = null; setData(null); setBusy(false); setWriting(false); setNotice(''); };
    if (enabled) void refresh();
    const app = AppState.addEventListener('change', state => { if (state !== 'active') hide(); else if (enabled) void refresh(); });
    const visibility = () => { if (document.visibilityState !== 'visible') hide(); else if (enabled) void refresh(); };
    if (Platform.OS === 'web') document.addEventListener('visibilitychange', visibility);
    return () => { active.current = false; hide(); app.remove(); if (Platform.OS === 'web') document.removeEventListener('visibilitychange', visibility); };
  }, [enabled, refresh]));
  useEffect(() => { if (refreshKey && enabled) queueMicrotask(() => void refresh()); }, [refreshKey, enabled, refresh]);
  async function choose(mode: RoutingMode) {
    if (!active.current || !enabled || !data || data.role !== 'driver' || mutation.current) return;
    const controller = new AbortController(), version = generation.current; mutation.current = controller; setWriting(true); const timer = setTimeout(() => controller.abort(), 12000);
    try { const next = await selectSharedTripRoute(client, who, ride, data.revision, mode, controller.signal); if (active.current && generation.current === version && !controller.signal.aborted) { store(next); setNotice(''); } }
    catch (error) { if (active.current && generation.current === version) { setNotice(error instanceof Error ? error.message : 'The route could not be confirmed.'); void refresh(); } }
    finally { clearTimeout(timer); if (mutation.current === controller) { mutation.current = null; setWriting(false); } }
  }
  return { data, busy, writing, notice, refresh, choose };
}
