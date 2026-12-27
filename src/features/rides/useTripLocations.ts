import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { uuid } from 'expo';
import type { SupabaseClient } from '@supabase/supabase-js';
import { subscribePrivateRefresh } from '@/lib/supabase/privateRefresh';
import { prepareDeviceLocation, watchDeviceLocation } from './deviceLocation';
import { beginTripLocation, readTripLocations, stopTripLocation, updateTripLocation, validLocationSample, type TripLocations, type LocationSample } from './tripLocationRepository';
const monotonic = () => performance.now();
export function useTripLocations(client: SupabaseClient, who: string, ride: string) {
  const [data, setData] = useState<(TripLocations & { receivedAt: number }) | null>(null), [notice, setNotice] = useState(''), [busy, setBusy] = useState(false), [sharing, setSharing] = useState(false), [starting, setStarting] = useState(false), [now, setNow] = useState(monotonic);
  const focused = useRef(false), generation = useRef(0), session = useRef<string | null>(null), watch = useRef<(() => void) | null>(null), preparing = useRef(false), lastSent = useRef(-Infinity);
  const reading = useRef<AbortController | null>(null), writing = useRef<AbortController | null>(null);
  const leaseDeadline = useRef(0);
  const stop = useCallback(() => {
    generation.current++; watch.current?.(); watch.current = null; writing.current?.abort(); writing.current = null;
    const id = session.current; session.current = null; leaseDeadline.current = 0; setSharing(false); setStarting(false);
    setData(old => old ? { ...old, participants: old.participants.map(p => p.mine ? { ...p, point: null, updatedAt: null, expiresAt: null } : p) } : null);
    if (id) { const controller = new AbortController(), timer = setTimeout(() => controller.abort(), 5000); void stopTripLocation(client, who, ride, id, controller.signal).catch(() => {}).finally(() => clearTimeout(timer)); }
  }, [client, who, ride]);
  const refresh = useCallback(async () => {
    if (!focused.current || AppState.currentState !== 'active' || reading.current || (Platform.OS === 'web' && document.visibilityState !== 'visible')) return;
    const controller = new AbortController(); reading.current = controller; const timer = setTimeout(() => controller.abort(), 12000); setBusy(true);
    try { const result = await readTripLocations(client, who, ride, controller.signal); if (focused.current && reading.current === controller && !controller.signal.aborted) { setData({ ...result, receivedAt: monotonic() }); setNow(monotonic()); setNotice(''); } }
    catch(e) { if (reading.current === controller && focused.current) { stop(); setData(null); setNotice(e instanceof Error ? e.message : 'Live locations are unavailable.'); } }
    finally { clearTimeout(timer); if (reading.current === controller) { reading.current = null; setBusy(false); } }
  }, [client, who, ride, stop]);
  useFocusEffect(useCallback(() => {
    focused.current = true; void refresh();
    const hide = () => { reading.current?.abort(); reading.current = null; setBusy(false); setData(null); if (!preparing.current) stop(); };
    const app = AppState.addEventListener('change', state => { if (state === 'active') void refresh(); else hide(); });
    const visible = () => { if (document.visibilityState === 'visible') void refresh(); else hide(); };
    if (Platform.OS === 'web') document.addEventListener('visibilitychange', visible);
    const a = subscribePrivateRefresh(client, who, () => void refresh());
    const b = subscribePrivateRefresh(client, who, () => void refresh(), () => {}, 'location');
    const poll = setInterval(() => void refresh(), 15000), clock = setInterval(() => { setNow(monotonic()); if (session.current && leaseDeadline.current && monotonic() >= leaseDeadline.current) { stop(); setNotice('Sharing paused because no fresh location arrived. You can start it again.'); } }, 1000);
    return () => { focused.current = false; hide(); stop(); app.remove(); a(); b(); clearInterval(poll); clearInterval(clock); if (Platform.OS === 'web') document.removeEventListener('visibilitychange', visible); };
  }, [client, who, refresh, stop]));
  useEffect(() => () => { watch.current?.(); }, []);
  async function start() {
    if (!focused.current || preparing.current || session.current) return;
    preparing.current = true; setStarting(true); setNotice(''); const version = ++generation.current;
    try {
      await prepareDeviceLocation(); preparing.current = false;
      if (!focused.current || generation.current !== version || AppState.currentState !== 'active') return;
      const id = uuid.v4(), controller = new AbortController(); session.current = id; writing.current = controller;
      const timer = setTimeout(() => controller.abort(), 10000);
      try { await beginTripLocation(client, who, ride, id, controller.signal); leaseDeadline.current = monotonic() + 50000; } finally { clearTimeout(timer); if (writing.current === controller) writing.current = null; }
      if (generation.current !== version || !focused.current) return;
      lastSent.current = -Infinity;
      const publish = async (sample: LocationSample) => {
        if (generation.current !== version || session.current !== id || writing.current || !focused.current || AppState.currentState !== 'active' || monotonic() - lastSent.current < 15000) return;
        if (!validLocationSample(sample)) { setNotice('Waiting for an accurate location. If access is approximate, enable Precise location in phone settings.'); return; }
        const request = new AbortController(); writing.current = request; lastSent.current = monotonic(); const timeout = setTimeout(() => request.abort(), 10000);
        try { const accepted = await updateTripLocation(client, who, ride, id, sample, request.signal); if (generation.current === version) { if (accepted) leaseDeadline.current = monotonic() + 50000; void refresh(); } }
        catch(e) { if (generation.current === version) { stop(); setNotice(e instanceof Error ? e.message : 'Location sharing stopped.'); } }
        finally { clearTimeout(timeout); if (writing.current === request) writing.current = null; }
      };
      const unsubscribe = await watchDeviceLocation(p => void publish(p), () => { if (generation.current === version) { stop(); setNotice('Location is unavailable. Check device location and try again.'); } });
      if (generation.current !== version || !focused.current) unsubscribe(); else { watch.current = unsubscribe; setSharing(true); }
    } catch(e) { if (generation.current === version) { stop(); setNotice(e instanceof Error ? e.message : 'Location sharing could not start.'); } }
    finally { preparing.current = false; if (focused.current) setStarting(false); }
  }
  const people = data?.participants.map(p => ({ ...p, point: p.point && p.expiresAt && Date.parse(p.expiresAt) - Date.parse(data.serverTime) > now - data.receivedAt ? p.point : null })) ?? [];
  return { data, people, notice, busy, sharing, starting, start, stop, refresh };
}
