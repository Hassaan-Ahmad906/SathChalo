import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState, Linking, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/features/auth/AuthProvider';
import { nativePush, listenPush, configureAppTips, restoreAppTips } from './nativePush';
import { createPushSession, type PushState } from './pushSession';
import { pushRequest } from './pushRepository';
type Push = PushState & { enable: () => void; disable: () => void; openSettings: () => void; tipsEnabled: boolean; tipsBusy: boolean; toggleTips: () => void };
const initial: PushState = { supported: false, available: false, enabled: false, busy: false, notice: '', settings: false, cleanup: false };
const PushContext = createContext<Push>({ ...initial, tipsEnabled: false, tipsBusy: false, toggleTips: () => {}, enable: () => {}, disable: () => {}, openSettings: () => {} });
export function PushProvider({ children }: { children: ReactNode }) {
  const { client, account, ready, beforeSignOut } = useAuth(), router = useRouter();
  const [state, setState] = useState(initial);
  const [tipsChoice, setTipsChoice] = useState<{ owner: string | null; enabled: boolean; busy: boolean }>({ owner: null, enabled: false, busy: false }), tipsVersion = useRef(0);
  const controller = useRef<ReturnType<typeof createPushSession> | null>(null);
  const identity = useRef<string | null>(null), tapPending = useRef<'refresh' | 'tips' | null>(null), who = account?.id ?? null;
  const tipsEnabled = tipsChoice.owner === who && tipsChoice.enabled, tipsBusy = tipsChoice.owner === who && tipsChoice.busy;
  useEffect(() => { identity.current = ready ? who : null; }, [ready, who]);
  useEffect(() => {
    if (Platform.OS !== 'android' || !client) return;
    let stopped = false, remove = () => {};
    const session = createPushSession(nativePush, (who, name, proof, signal, token) => pushRequest(client, who, name, proof, signal, token), setState);
    controller.current = session;
    const unregister = beforeSignOut(async () => { tipsVersion.current++; await configureAppTips(null, false); await session.disable(); });
    const appState = AppState.addEventListener('change', next => { if (next === 'active') void session.refresh(); });
    void listenPush(value => { void session.tokenChanged(value); }, kind => {
      if (identity.current) router.push(kind === 'tips' ? '/home' : '/notifications'); else tapPending.current = kind;
    }).then(cleanup => { if (stopped) cleanup(); else remove = cleanup; });
    return () => { stopped = true; session.stop(); controller.current = null; appState.remove(); unregister(); remove(); };
  }, [client, router, beforeSignOut]);
  useEffect(() => {
    if (!ready) return;
    void controller.current?.setAccount(who);
    if (who && tapPending.current) { const kind = tapPending.current; tapPending.current = null; router.push(kind === 'tips' ? '/home' : '/notifications'); }
  }, [ready, who, router]);
  useEffect(() => {
    if (Platform.OS !== 'android' || !ready) return; const v = ++tipsVersion.current; let active = true;
    void restoreAppTips(who).then(enabled => { if (active && v === tipsVersion.current) setTipsChoice({ owner: who, enabled, busy: false }); }).catch(() => {});
    return () => { active = false; };
  }, [ready, who]);
  async function toggleTips() {
    if (tipsBusy || !who || identity.current !== who) return; const v = ++tipsVersion.current; setTipsChoice({ owner: who, enabled: tipsEnabled, busy: true });
    try { const enabled = await configureAppTips(who, !tipsEnabled); if (v === tipsVersion.current) setTipsChoice({ owner: who, enabled, busy: false }); }
    finally { if (v === tipsVersion.current) setTipsChoice(previous => ({ ...previous, busy: false })); }
  }
  return <PushContext.Provider value={{ ...state, tipsEnabled, tipsBusy, toggleTips: () => { void toggleTips().catch(() => {}); }, enable: () => { void controller.current?.enable(); }, disable: () => { void controller.current?.disable(); },
    openSettings: () => { void Linking.openSettings().catch(() => {}); } }}>{children}</PushContext.Provider>;
}
export const usePush = () => useContext(PushContext);
