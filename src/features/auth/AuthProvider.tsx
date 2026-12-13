import { createContext, type ReactNode, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';

import { createAppAuthClient } from '@/lib/supabase/client';

type Account = { id: string; email?: string };
type Result = { ok: true } | { ok: false; message: string };
type Auth = {
  client: ReturnType<typeof createAppAuthClient>;
  account: Account | null;
  ready: boolean;
  signIn: (email: string, password: string) => Promise<Result>;
  changePassword: (currentPassword: string, password: string) => Promise<Result>;
  signOut: () => Promise<Result>;
  beforeSignOut: (handler: () => Promise<void>) => () => void;
};
const AuthContext = createContext<Auth | null>(null);
const unavailable: Result = { ok: false, message: 'Sign-in is temporarily unavailable. Please try again later.' };

export function AuthProvider({ children }: { children: ReactNode }) {
  const [client] = useState(createAppAuthClient);
  const [account, setAccount] = useState<Account | null>(null);
  const [ready, setReady] = useState(false);
  const signOutHandlers = useRef(new Set<() => Promise<void>>());
  const beforeSignOut = useCallback((handler: () => Promise<void>) => { signOutHandlers.current.add(handler); return () => { signOutHandlers.current.delete(handler); }; }, []);

  useEffect(() => {
    let active = true;
    let revision = 0;
    const initialRevision = revision;
    const subscription = client?.auth.onAuthStateChange((event, session) => {
      if (!active || event === 'INITIAL_SESSION') return;
      revision += 1;
      setAccount(session?.user ? { id: session.user.id, email: session.user.email } : null);
      setReady(true);
    }).data.subscription;
    // Validate a restored account against the auth server, not a cached user blob.
    const restore = client ? client.auth.getUser() : Promise.resolve(null);
    void restore.then((result) => {
      if (!active || revision !== initialRevision) return;
      const user = result && !result.error ? result.data.user : null;
      setAccount(user ? { id: user.id, email: user.email } : null);
      setReady(true);
    }).catch(() => { if (active && revision === initialRevision) { setAccount(null); setReady(true); } });
    const refresh = (state: string) => {
      if (state === 'active') client?.auth.startAutoRefresh();
      else client?.auth.stopAutoRefresh();
    };
    const appState = Platform.OS !== 'web' ? AppState.addEventListener('change', refresh) : null;
    if (Platform.OS !== 'web') refresh(AppState.currentState ?? 'unknown');
    else client?.auth.startAutoRefresh();
    return () => { active = false; subscription?.unsubscribe(); appState?.remove(); client?.auth.stopAutoRefresh(); };
  }, [client]);

  async function signIn(email: string, password: string): Promise<Result> {
    if (!client) return unavailable;
    try {
      const { data, error } = await client.auth.signInWithPassword({ email: email.trim(), password });
      if (error || !data.session || !data.user) return { ok: false, message: error?.status === 429 ? 'Too many attempts. Please wait before trying again.' : 'Unable to sign in. Check your account details or try again shortly.' };
      setAccount({ id: data.user.id, email: data.user.email });
      return { ok: true };
    } catch { return unavailable; }
  }

  async function changePassword(currentPassword: string, password: string): Promise<Result> {
    if (!client || !account) return { ok: false, message: 'Sign in with your temporary password before changing it.' };
    if (!currentPassword) return { ok: false, message: 'Enter your current password.' };
    if (password.length < 12 || password.length > 128) return { ok: false, message: 'Use a password between 12 and 128 characters.' };
    if (password === currentPassword) return { ok: false, message: 'Choose a different password from your current one.' };
    try {
      const { error } = await client.auth.updateUser({ password, current_password: currentPassword });
      if (error) return { ok: false, message: 'Unable to update your password. Sign in again or contact your university reviewer.' };
      return { ok: true };
    } catch { return { ok: false, message: 'Unable to update your password. Please try again shortly.' }; }
  }

  async function signOut(): Promise<Result> {
    if (!client) { setAccount(null); return { ok: true }; }
    try {
      await Promise.allSettled([...signOutHandlers.current].map(handler => handler()));
      await client.auth.signOut({ scope: 'local' });
      const { data, error } = await client.auth.getSession();
      if (error || data.session) return { ok: false, message: 'Unable to finish signing out. Please try again.' };
      setAccount(null);
      return { ok: true };
    } catch { return { ok: false, message: 'Unable to finish signing out. Please try again.' }; }
  }

  return <AuthContext.Provider value={{ client, account, ready, signIn, changePassword, signOut, beforeSignOut }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error('AuthProvider is required.');
  return auth;
}
