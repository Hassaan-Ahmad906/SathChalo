import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useAuth } from '@/features/auth/AuthProvider';
import { findPlaces, namePlace } from './mapServiceClient';
import type { PublicPlace, PublicPoint } from './mapConfig';
// One operation generation protects text, reverse lookup and pin from stale replies.
export function usePlaceLookup() {
  const { client, account } = useAuth();
  const who = account?.id;
  const [places, setPlaces] = useState<PublicPlace[]>([]), [busy, setBusy] = useState(false), [notice, setNotice] = useState('');
  const abort = useRef<AbortController | null>(null), version = useRef(0), focused = useRef(false), cache = useRef(new Map<string, { at: number; places: PublicPlace[] }>());
  const cancel = useCallback(() => { version.current++; abort.current?.abort(); abort.current = null; setBusy(false); setPlaces([]); setNotice(''); }, []);
  useFocusEffect(useCallback(() => { focused.current = true; return () => { focused.current = false; cancel(); }; }, [cancel]));
  useEffect(() => { const sub = AppState.addEventListener('change', state => { if (state !== 'active') cancel(); }); const visible = () => { if (document.visibilityState !== 'visible') cancel(); }; if (Platform.OS === 'web') document.addEventListener('visibilitychange', visible); return () => { sub.remove(); if (Platform.OS === 'web') document.removeEventListener('visibilitychange', visible); }; }, [cancel]);
  const lookup = useCallback(async (query: string | PublicPoint): Promise<PublicPlace[] | null> => {
    cancel(); if (!client || !who || !focused.current || AppState.currentState === 'background' || AppState.currentState === 'inactive' || (Platform.OS === 'web' && document.visibilityState === 'hidden')) return null;
    const current = version.current, request = new AbortController(); abort.current = request;
    const signature = JSON.stringify(query), cached = cache.current.get(signature);
    if (cached && Date.now() - cached.at < 900000) { abort.current = null; setPlaces(typeof query === 'string' ? cached.places : []); return cached.places; }
    setBusy(true); const timer = setTimeout(() => request.abort(), 10000);
    try {
      const result = typeof query === 'string' ? await findPlaces(client, who, query, request.signal) : [await namePlace(client, who, query, request.signal)].filter((p): p is PublicPlace => p !== null);
      if (request.signal.aborted || version.current !== current) return null;
      if (cache.current.size >= 20) cache.current.delete(cache.current.keys().next().value!); cache.current.set(signature, { at: Date.now(), places: result }); setPlaces(typeof query === 'string' ? result : []); return result;
    } catch { if (current === version.current) setNotice('Place search is unavailable. Choose a pin and add its public name.'); return null; }
    finally { clearTimeout(timer); if (current === version.current) { abort.current = null; setBusy(false); } }
  }, [client, who, cancel]);
  return { places, busy, notice, lookup, cancel };
}
