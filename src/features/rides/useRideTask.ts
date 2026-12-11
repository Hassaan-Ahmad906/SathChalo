import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { RideError, type Operation } from './rideRepository';
export function useRideTask(clear: () => void) {
  const [busy, setBusy] = useState(false), [notice, setNotice] = useState(''), [uncertain, setUncertain] = useState<Operation | null>(null), [revision, setRevision] = useState(0);
  const active = useRef(false), generation = useRef(0), pending = useRef(false), abort = useRef<AbortController | null>(null), mutation = useRef<Operation | null>(null), clearView = useRef(clear);
  useEffect(() => { clearView.current = clear; }, [clear]);
  useFocusEffect(useCallback(() => {
    const show = () => { active.current = true; setRevision(v => v + 1); };
    const hide = () => {
      active.current = false; generation.current++; abort.current?.abort(); pending.current = false; setBusy(false); clearView.current();
      if (mutation.current) { setUncertain(mutation.current); setNotice('This action may have completed. Check the latest status before trying again.'); }
    };
    show(); const listener = AppState.addEventListener('change', value => value === 'active' ? show() : hide());
    const visibility = () => document.visibilityState === 'visible' ? show() : hide();
    if (Platform.OS === 'web') { document.addEventListener('visibilitychange', visibility); window.addEventListener('pagehide', hide); }
    return () => { hide(); listener.remove(); if (Platform.OS === 'web') { document.removeEventListener('visibilitychange', visibility); window.removeEventListener('pagehide', hide); } };
  }, []));
  const run = useCallback(async (work: (signal: AbortSignal, current: () => boolean) => Promise<void>, operation?: Operation) => {
    if (!active.current || pending.current) return;
    pending.current = true; setBusy(true); setNotice(''); const version = generation.current, controller = new AbortController(); abort.current = controller;
    if (operation) mutation.current = operation;
    const current = () => active.current && version === generation.current && !controller.signal.aborted;
    const timer = setTimeout(() => controller.abort(), 20000);
    let changed = false;
    try {
      await work(controller.signal, current);
      if (operation && current()) { mutation.current = null; setUncertain(null); changed = true; }
      else if (operation && active.current && version === generation.current) { setUncertain(operation); setNotice('This action may have completed. Check the latest status before trying again.'); }
    }
    catch (error) {
      if (active.current && version === generation.current) {
        setNotice(error instanceof RideError ? error.message : 'Your trip details could not be loaded. Refresh and try again.');
        if (operation && (!(error instanceof RideError) || error.uncertain)) setUncertain(operation);
        else if (operation) { mutation.current = null; clearView.current(); }
      }
    } finally { clearTimeout(timer); if (version === generation.current) { pending.current = false; setBusy(false); abort.current = null; if (changed) setRevision(v => v + 1); } }
  }, []);
  const reconciled = useCallback(() => { mutation.current = null; setUncertain(null); setNotice(''); setRevision(v => v + 1); }, []);
  return { busy, notice, uncertain, revision, run, reconciled, refresh: () => setRevision(v => v + 1) };
}
