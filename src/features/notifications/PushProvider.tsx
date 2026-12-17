import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState, Linking, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/features/auth/AuthProvider';
import { nativePush, listenPush } from './nativePush';
import { createPushSession, type PushState } from './pushSession';
import { pushRequest } from './pushRepository';
type Push = PushState & { enable: () => void; disable: () => void; openSettings: () => void };
const initial: PushState = { supported: false, available: false, enabled: false, busy: false, notice: '', settings: false, cleanup: false };
const PushContext = createContext<Push>({ ...initial, enable: () => {}, disable: () => {}, openSettings: () => {} });
export function PushProvider({ children }: { children: ReactNode }) {
  const { client, account, ready, beforeSignOut } = useAuth(), router = useRouter();
  const [state, setState] = useState(initial);
  const controller = useRef<ReturnType<typeof createPushSession> | null>(null);
  const identity = useRef<string | null>(null), tapPending = useRef(false), who = account?.id ?? null;
  useEffect(() => { identity.current = ready ? who : null; }, [ready, who]);
  useEffect(() => {
    if (Platform.OS !== 'android' || !client) return;
    let stopped = false, remove = () => {};
    const session = createPushSession(nativePush, (who, name, proof, signal, token) => pushRequest(client, who, name, proof, signal, token), setState);
    controller.current = session;
    const unregister = beforeSignOut(() => session.disable());
    const appState = AppState.addEventListener('change', next => { if (next === 'active') void session.refresh(); });
    void listenPush(value => { void session.tokenChanged(value); }, () => {
      if (identity.current) router.push('/notifications'); else tapPending.current = true;
    }).then(cleanup => { if (stopped) cleanup(); else remove = cleanup; });
    return () => { stopped = true; session.stop(); controller.current = null; appState.remove(); unregister(); remove(); };
  }, [client, router, beforeSignOut]);
  useEffect(() => {
    if (!ready) return;
    void controller.current?.setAccount(who);
    if (who && tapPending.current) { tapPending.current = false; router.push('/notifications'); }
  }, [ready, who, router]);
  return <PushContext.Provider value={{ ...state, enable: () => { void controller.current?.enable(); }, disable: () => { void controller.current?.disable(); },
    openSettings: () => { void Linking.openSettings().catch(() => {}); } }}>{children}</PushContext.Provider>;
}
export const usePush = () => useContext(PushContext);
