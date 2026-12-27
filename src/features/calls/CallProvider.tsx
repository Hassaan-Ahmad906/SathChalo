import { createContext, type ReactNode, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';
import { uuid } from 'expo';
import type { SupabaseClient } from '@supabase/supabase-js';
import { useAuth } from '@/features/auth/AuthProvider';
import { subscribePrivateRefresh } from '@/lib/supabase/privateRefresh';
import { actOnCall, callSecondsRemaining, CallError, listCalls, resolveCall, type Call, type CallAction, type CallKind } from './callRepository';
import { useCallMedia } from './useCallMedia';
import { isMediaPermissionPending } from './mediaPlatform';
import { CallModal } from './CallModal';

type Actions = { start: (booking: string, kind: CallKind) => void; busy: boolean; overlayVisible?: boolean };
const Context = createContext<Actions>({ start: () => {}, busy: true });
export const useCalls = () => useContext(Context);
const active = (c: Call | null) => c?.status === 'ringing' || c?.status === 'accepted';
export function CallProvider({ children }: { children: ReactNode }) {
  const { account, client, ready } = useAuth();
  if (!ready || !account || !client) return <Context.Provider value={{ start: () => {}, busy: true }}>{children}</Context.Provider>;
  return <CallSession key={account.id} client={client} who={account.id}>{children}</CallSession>;
}
function CallSession({ client, who, children }: { client: SupabaseClient; who: string; children: ReactNode }) {
  const [call, setCall] = useState<Call | null>(null), [visible, setVisible] = useState(false), [kind, setKind] = useState<CallKind>('voice');
  const [busy, setBusy] = useState(false), [notice, setNotice] = useState(''), [consent, setConsent] = useState<string | null>(null);
  const [pending, setPending] = useState<CallAction | null>(null), [remaining, setRemaining] = useState(0);
  const current = useRef<Call | null>(null), operation = useRef<CallAction | null>(null), writing = useRef(false), foreground = useRef(false);
  const generation = useRef(0), refreshRef = useRef<() => void>(() => {}), actionAbort = useRef<AbortController | null>(null);
  const clock = useRef({ at: 0, server: 0 }), lastLimited = useRef<string | null>(null);
  const consentOperation = useRef<string | null>(null);
  const participatingCall = useRef<string | null>(null);
  const consentToCall = useCallback((id: string) => { participatingCall.current = id; setConsent(id); }, []);
  const media = useCallMedia(client, who, call, consent);
  const stopMedia = media.stop;
  const hasMediaRoom = media.hasRoom;
  const update = useCallback((value: Call) => {
    const previous = current.current;
    if (previous && ((previous.callId === value.callId
      && (Date.parse(previous.serverTime) > Date.parse(value.serverTime) || (!active(previous) && active(value))))
      || (previous.callId !== value.callId && Date.parse(previous.createdAt) > Date.parse(value.createdAt)))) return false;
    current.current = value; setCall(value); setKind(value.kind);
    clock.current = { at: performance.now(), server: Date.parse(value.serverTime) };
    setRemaining(callSecondsRemaining(value));
    if (!active(value)) { participatingCall.current = null; stopMedia(); setConsent(null); }
    return true;
  }, [stopMedia]);
  // End is best-effort on background/unmount. Provider cleanup independently
  // retires a missing peer; capture always stops synchronously on this client.
  const endOnExit = useCallback(() => {
    const selected = current.current;
    const participated = selected && participatingCall.current === selected.callId;
    participatingCall.current = null;
    stopMedia(); setConsent(null); consentOperation.current = null;
    // A passive second session must not end a call owned by another device.
    // Capture always stops; only this session's explicit consent owns cleanup.
    if (selected && active(selected) && participated) {
      const action: CallAction = { action: 'end', callId: selected.callId, operationId: uuid.v4() };
      const controller = new AbortController(), timer = setTimeout(() => controller.abort(), 5000);
      void actOnCall(client, who, action, controller.signal).catch(() => {}).finally(() => clearTimeout(timer));
    }
  }, [client, who, stopMedia]);
  useEffect(() => {
    let stopCurrent = () => {};
    function start() {
      stopCurrent(); foreground.current = true; const version = ++generation.current;
      let stopped = false, fetching = false, queued = false, denied = false;
      let readAbort: AbortController | null = null, lastRead = 0;
      const valid = () => !stopped && version === generation.current;
      const refresh = async () => {
        if (!valid() || denied) return;
        if (fetching) { queued = true; return; }
        fetching = true; lastRead = performance.now(); readAbort = new AbortController();
        const timer = setTimeout(() => readAbort?.abort(), 10000);
        try {
          const op = operation.current;
          if (op) {
            const resolved = await resolveCall(client, who, op.operationId, readAbort.signal);
            if (!valid()) return;
            if (resolved) {
              operation.current = null; setPending(null); setNotice('');
              if (active(resolved) && consentOperation.current === op.operationId && (op.action === 'request' || (op.action === 'respond' && op.accept))) consentToCall(resolved.callId);
              update(resolved); setVisible(true);
            }
          }
          const calls = await listCalls(client, who, true, readAbort.signal);
          if (!valid()) return;
          const next = calls[0];
          if (next) { update(next); setVisible(true); setNotice(''); }
          else if (current.current && active(current.current)) {
            stopMedia(); setConsent(null);
            const history = await listCalls(client, who, false, readAbort.signal);
            if (!valid()) return;
            const ended = history.find(c => c.callId === current.current?.callId);
            if (ended) update(ended); else { current.current = null; setCall(null); setVisible(false); }
          }
        } catch (error) {
          if (valid()) {
            if (active(current.current)) { stopMedia(); setConsent(null); setNotice('The call could not be checked. Media is paused.'); }
            if (error instanceof CallError && error.denied) { denied = true; stopMedia(); setConsent(null); current.current = null; setCall(null); setVisible(false); }
          }
        } finally {
          clearTimeout(timer); fetching = false;
          if (valid() && queued) { queued = false; void refresh(); }
        }
      };
      refreshRef.current = () => { denied = false; void refresh(); };
      const unsubscribe = subscribePrivateRefresh(client, who, () => { void refresh(); });
      void refresh();
      const timer = setInterval(() => {
        if (!valid()) return;
        const selected = current.current, elapsed = performance.now() - clock.current.at;
        if (selected && active(selected)) {
          const left = callSecondsRemaining(selected, elapsed);
          setRemaining(left);
          if (left === 0 && lastLimited.current !== selected.callId) {
            lastLimited.current = selected.callId; endOnExit(); setNotice('This call has ended.');
          }
        }
        if (performance.now() - lastRead >= (active(selected) ? 1000 : 10000)) void refresh();
      }, 500);
      stopCurrent = () => {
        stopped = true; foreground.current = false; generation.current++; readAbort?.abort(); actionAbort.current?.abort();
        clearInterval(timer); unsubscribe(); refreshRef.current = () => {}; writing.current = false;
      };
    }
    const isForeground = () => Platform.OS !== 'web' ? AppState.currentState === 'active' : document.visibilityState === 'visible';
    if (isForeground()) start();
    const hide = () => { endOnExit(); stopCurrent(); setBusy(false); };
    const state = AppState.addEventListener('change', value => {
      if (value === 'active') start();
      else if (value === 'background') {
        if (isMediaPermissionPending() && !hasMediaRoom()) {
          // Pause private refresh while Android owns the permission dialog.
          // prepareMedia waits for active before admission or capture. Existing
          // rooms and every normal background/unmount still stop immediately.
          stopCurrent(); setBusy(false);
        } else hide();
      }
    });
    const visibility = () => { if (document.visibilityState === 'visible') start(); else hide(); };
    if (Platform.OS === 'web') { document.addEventListener('visibilitychange', visibility); window.addEventListener('pagehide', hide); }
    return () => {
      endOnExit(); stopCurrent(); state.remove();
      if (Platform.OS === 'web') { document.removeEventListener('visibilitychange', visibility); window.removeEventListener('pagehide', hide); }
    };
  }, [client, who, update, endOnExit, stopMedia, hasMediaRoom, consentToCall]);
  async function execute(action: CallAction) {
    if (!foreground.current || writing.current) return;
    writing.current = true; setBusy(true); setNotice(''); operation.current = action; setPending(action); setVisible(true);
    consentOperation.current = action.action === 'request' || (action.action === 'respond' && action.accept) ? action.operationId : null;
    if (action.action === 'end' || (action.action === 'respond' && !action.accept)) { media.stop(); setConsent(null); }
    const version = generation.current, controller = new AbortController(); actionAbort.current = controller;
    const timer = setTimeout(() => controller.abort(), 15000);
    try {
      const result = await actOnCall(client, who, action, controller.signal);
      if (foreground.current && version === generation.current) {
        operation.current = null; setPending(null); update(result);
        if (active(result) && (action.action === 'request' || (action.action === 'respond' && action.accept))) consentToCall(result.callId);
      }
    } catch (error) {
      if (foreground.current && version === generation.current) {
        if (operation.current?.operationId === action.operationId) {
          setNotice(error instanceof CallError ? error.message : 'The call could not be checked.');
          if (!(error instanceof CallError) || !error.uncertain) { operation.current = null; setPending(null); }
        }
      }
    } finally {
      clearTimeout(timer);
      if (version === generation.current) { writing.current = false; setBusy(false); refreshRef.current(); }
    }
  }
  const end = () => {
    const selected = current.current;
    if (!selected || !active(selected)) { setVisible(false); setNotice(''); return; }
    void execute(selected.incoming && selected.status === 'ringing'
      ? { action: 'respond', callId: selected.callId, accept: false, operationId: uuid.v4() }
      : { action: 'end', callId: selected.callId, operationId: uuid.v4() });
  };
  return <Context.Provider value={{ busy: busy || active(call) || !!pending, overlayVisible: visible, start: (booking, selectedKind) => {
    if (busy || active(current.current) || operation.current) { setVisible(true); return; }
    setKind(selectedKind); current.current = null; participatingCall.current = null; setCall(null); setConsent(null); setNotice('');
    void execute({ action: 'request', bookingId: booking, kind: selectedKind, operationId: uuid.v4() });
  } }}>
    {children}
    <CallModal visible={visible} call={call} kind={kind} busy={busy} pending={pending} remaining={remaining} notice={notice} media={media}
      end={end} accept={() => { if (call) void execute({ action: 'respond', callId: call.callId, accept: true, operationId: uuid.v4() }); }}
      check={() => refreshRef.current()} retry={() => { if (operation.current) void execute(operation.current); }}
      join={() => { if (call?.status === 'accepted') consentToCall(call.callId); }} />
  </Context.Provider>;
}
