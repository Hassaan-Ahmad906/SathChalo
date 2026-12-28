import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { currentMapLocation } from './currentMapLocation';
import type { MapPosition } from './mapLocation';
export function useMapLocation(empty: boolean, selection: string) {
  const [position, setPosition] = useState<MapPosition | null>(null), [busy, setBusy] = useState(false), [notice, setNotice] = useState(''), [requested, setRequested] = useState<string | null>(null);
  const abort = useRef<AbortController | null>(null), focused = useRef(false);
  const clear = useCallback(() => { abort.current?.abort(); abort.current = null; setBusy(false); setPosition(null); setRequested(null); setNotice(''); }, []);
  const locate = useCallback(async (ask = true) => {
    abort.current?.abort(); if (!focused.current) return;
    const controller = new AbortController(); abort.current = controller; setBusy(true); setNotice('');
    const point = await currentMapLocation(ask, controller.signal).catch(() => null);
    if (abort.current !== controller || controller.signal.aborted || !focused.current) return;
    setPosition(point); setRequested(ask && point ? selection : null); setBusy(false); abort.current = null;
    if (ask && !point) setNotice('Location unavailable. Allow location in device settings, or search a place.');
  }, [selection]);
  useFocusEffect(useCallback(() => {
    focused.current = true; if (empty) void locate(false);
    return () => { focused.current = false; clear(); };
  }, [empty, locate, clear]));
  useEffect(() => {
    const stop = () => clear(), listener = AppState.addEventListener('change', state => { if (state !== 'active') stop(); else if (empty) void locate(false); });
    const hide = () => { if (document.hidden) stop(); };
    if (Platform.OS === 'web') document.addEventListener('visibilitychange', hide);
    return () => { listener.remove(); if (Platform.OS === 'web') document.removeEventListener('visibilitychange', hide); };
  }, [clear, empty, locate]);
  // Expire the dot rather than present a stale fix as a live position.
  useEffect(() => { if (!position) return; const timer = setTimeout(clear, Math.max(0, position.sampledAt + 120000 - Date.now())); return () => clearTimeout(timer); }, [position, clear]);
  return { position, center: empty || requested === selection ? position ?? undefined : undefined, busy, notice, locate };
}
