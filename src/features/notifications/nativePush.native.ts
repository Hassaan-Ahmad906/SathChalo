import { uuid } from 'expo';
import * as SecureStore from 'expo-secure-store';
import type { NativePush, PushPreference } from './pushSession';
type SDK = typeof import('expo-notifications');
let loading: Promise<SDK | null> | undefined;
const sdk = () => loading ??= import('expo-notifications').catch(() => null);
const storageKey = 'sathchalo.push.preference.v1';
async function bounded<T>(work: Promise<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;
  try { return await Promise.race([work, new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error('Alerts unavailable.')), 8000); })]); }
  finally { clearTimeout(timer!); }
}
export const nativePush: NativePush = {
  initialize: async () => !!await sdk(),
  read: async () => {
    const raw = await SecureStore.getItemAsync(storageKey); if (!raw) return null;
    try {
      const p = JSON.parse(raw);
      if (typeof p?.installation !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(p.installation)
        || typeof p.enabled !== 'boolean' || (p.owner !== null && (typeof p.owner !== 'string' || !/^[0-9a-f-]{36}$/i.test(p.owner)))) throw new Error();
      return { installation: p.installation, owner: p.owner, enabled: p.enabled, cleanup: p.cleanup === true };
    } catch { throw new Error('Alerts preference unavailable.'); }
  },
  write: (p: PushPreference) => SecureStore.setItemAsync(storageKey, JSON.stringify(p)),
  newId: () => uuid.v4(),
  permission: async ask => {
    const n = await sdk(); if (!n) throw new Error();
    // Channel creation precedes the Android 13+ permission/token APIs.
    await n.setNotificationChannelAsync('updates', { name: 'Ride and message updates', importance: n.AndroidImportance.DEFAULT,
      lockscreenVisibility: n.AndroidNotificationVisibility.PRIVATE, vibrationPattern: [0, 180] });
    let p = await n.getPermissionsAsync(); if (ask && !p.granted && p.canAskAgain) p = await n.requestPermissionsAsync();
    return { granted: p.granted, canAskAgain: p.canAskAgain };
  },
  token: async () => { const n = await sdk(); if (!n) throw new Error(); const value = await bounded(n.getDevicePushTokenAsync());
    if (value.type !== 'android' || typeof value.data !== 'string') throw new Error(); return value.data; },
  clear: async () => { const n = await sdk(); if (!n) return; await n.dismissAllNotificationsAsync(); n.clearLastNotificationResponse(); await bounded(n.unregisterForNotificationsAsync()); },
};
export async function listenPush(token: (value: string) => void, tap: () => void): Promise<() => void> {
  const n = await sdk(); if (!n) return () => {};
  // Foreground content comes from the independently authorized in-app inbox.
  n.setNotificationHandler({ handleNotification: async () => ({ shouldShowBanner: false, shouldShowList: false, shouldPlaySound: false, shouldSetBadge: false }) });
  const changed = n.addPushTokenListener(value => { if (value.type === 'android' && typeof value.data === 'string') token(value.data); });
  const respond = (response: import('expo-notifications').NotificationResponse | null) => {
    if (!response) return; n.clearLastNotificationResponse();
    if (response.actionIdentifier === n.DEFAULT_ACTION_IDENTIFIER && response.notification.request.content.data?.kind === 'refresh') tap();
  };
  const response = n.addNotificationResponseReceivedListener(respond); respond(n.getLastNotificationResponse());
  return () => { changed.remove(); response.remove(); n.setNotificationHandler(null); };
}
