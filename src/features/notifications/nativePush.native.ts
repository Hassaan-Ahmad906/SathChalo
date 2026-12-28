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
    await n.setNotificationChannelAsync('activity-v2', { name: 'Messages and ride activity', importance: n.AndroidImportance.HIGH,
      lockscreenVisibility: n.AndroidNotificationVisibility.PRIVATE, sound: 'default', lightColor: '#087F6D', vibrationPattern: [0, 180] });
    await n.setNotificationChannelAsync('calls-v2', { name: 'Incoming calls', importance: n.AndroidImportance.MAX,
      lockscreenVisibility: n.AndroidNotificationVisibility.PRIVATE, sound: 'default', lightColor: '#58D4B2', vibrationPattern: [0, 300, 150, 300] });
    await n.setNotificationChannelAsync('commute-tips', { name: 'Optional commute tips', importance: n.AndroidImportance.DEFAULT,
      lockscreenVisibility: n.AndroidNotificationVisibility.PRIVATE, sound: 'default' });
    let p = await n.getPermissionsAsync(); if (ask && !p.granted && p.canAskAgain) p = await n.requestPermissionsAsync();
    return { granted: p.granted, canAskAgain: p.canAskAgain };
  },
  token: async () => { const n = await sdk(); if (!n) throw new Error(); const value = await bounded(n.getDevicePushTokenAsync());
    if (value.type !== 'android' || typeof value.data !== 'string') throw new Error(); return value.data; },
  clear: async () => { const n = await sdk(); if (!n) return; await n.dismissAllNotificationsAsync(); n.clearLastNotificationResponse(); await bounded(n.unregisterForNotificationsAsync()); },
};
export async function listenPush(token: (value: string) => void, tap: (kind: 'refresh' | 'tips') => void): Promise<() => void> {
  const n = await sdk(); if (!n) return () => {};
  // Foreground content comes from the independently authorized in-app inbox.
  n.setNotificationHandler({ handleNotification: async () => ({ shouldShowBanner: false, shouldShowList: false, shouldPlaySound: false, shouldSetBadge: false }) });
  const changed = n.addPushTokenListener(value => { if (value.type === 'android' && typeof value.data === 'string') token(value.data); });
  const respond = (response: import('expo-notifications').NotificationResponse | null) => {
    if (!response) return; n.clearLastNotificationResponse();
    const kind = response.notification.request.content.data?.kind;
    if (response.actionIdentifier === n.DEFAULT_ACTION_IDENTIFIER && (kind === 'refresh' || kind === 'tips')) tap(kind);
  };
  const response = n.addNotificationResponseReceivedListener(respond); respond(n.getLastNotificationResponse());
  return () => { changed.remove(); response.remove(); n.setNotificationHandler(null); };
}

const tipsPreferenceName = 'sathchalo.commute.tips.v1', tipsId = 'sathchalo-weekly-commute-tip';
let tipsQueue = Promise.resolve(false);
function serializeTips(work: () => Promise<boolean>) { const next = tipsQueue.then(work, work); tipsQueue = next.catch(() => false); return next; }
export function restoreAppTips(owner: string | null): Promise<boolean> {
  return serializeTips(async () => {
    const n = await sdk(); if (!n) return false;
    let saved: { owner?: unknown; enabled?: unknown } = {};
    try { saved = JSON.parse(await SecureStore.getItemAsync(tipsPreferenceName) ?? '{}'); } catch {}
    if (!owner || saved.owner !== owner || saved.enabled !== true || !(await n.getPermissionsAsync()).granted) {
      await n.cancelScheduledNotificationAsync(tipsId); await SecureStore.deleteItemAsync(tipsPreferenceName); return false;
    }
    const pending = await n.getAllScheduledNotificationsAsync();
    if (!pending.some(item => item.identifier === tipsId)) { await SecureStore.deleteItemAsync(tipsPreferenceName); return false; }
    return true;
  });
}
export function configureAppTips(owner: string | null, enabled: boolean): Promise<boolean> {
  return serializeTips(async () => {
    const n = await sdk(); if (!n) return false;
    await n.cancelScheduledNotificationAsync(tipsId);
    if (!enabled || !owner) { await SecureStore.deleteItemAsync(tipsPreferenceName); return false; }
    if (!(await nativePush.permission(true)).granted) return false;
    await n.scheduleNotificationAsync({ identifier: tipsId, content: { title: 'SathChalo: a smarter campus commute',
      body: 'Plan your next ride, explore Smart commute, and share the journey with your campus.', data: { kind: 'tips' }, color: '#087F6D' },
      trigger: { type: n.SchedulableTriggerInputTypes.WEEKLY, weekday: 2, hour: 18, minute: 0, channelId: 'commute-tips' } });
    await SecureStore.setItemAsync(tipsPreferenceName, JSON.stringify({ owner, enabled: true })); return true;
  });
}
