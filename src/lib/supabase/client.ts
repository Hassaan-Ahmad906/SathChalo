import 'react-native-url-polyfill/auto';
import './nativePkceCrypto';
import { createClient } from '@supabase/supabase-js';
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

import { readPublicSupabaseConfig } from './config';

export function createAppAuthClient({ transient = false }: { transient?: boolean } = {}) {
  if (Platform.OS === 'web' && typeof window === 'undefined') return null;
  const config = readPublicSupabaseConfig(process.env.EXPO_PUBLIC_SUPABASE_URL, process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
  if (!config) return null;
  const memory = new Map<string, string>();
  const storage = transient || Platform.OS === 'web' ? {
    getItem: (key: string) => memory.get(key) ?? null,
    setItem: (key: string, value: string) => { memory.set(key, value); },
    removeItem: (key: string) => { memory.delete(key); },
  } : {
    getItem: (key: string) => SecureStore.getItemAsync(key),
    setItem: (key: string, value: string) => SecureStore.setItemAsync(key, value),
    removeItem: (key: string) => SecureStore.deleteItemAsync(key),
  };
  const boundedFetch: typeof fetch = async (input, init) => {
    const controller = new AbortController();
    const forwardAbort = () => controller.abort();
    if (init?.signal?.aborted) controller.abort();
    init?.signal?.addEventListener('abort', forwardAbort, { once: true });
    const timeout = setTimeout(() => controller.abort(), 15_000);
    try { return await fetch(input, { ...init, signal: controller.signal }); }
    finally { clearTimeout(timeout); init?.signal?.removeEventListener('abort', forwardAbort); }
  };
  return createClient(config.url, config.publishableKey, {
    // The pinned SDK deduplicates refreshes and guards late writes itself.
    // A legacy process lock queues logout behind an unrelated refresh request.
    auth: { storage, persistSession: !transient, autoRefreshToken: false, detectSessionInUrl: false, flowType: 'pkce', ...(transient ? { storageKey: 'sathchalo-recovery' } : {}) },
    global: { fetch: boundedFetch },
  });
}
