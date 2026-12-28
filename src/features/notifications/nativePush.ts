import type { NativePush } from './pushSession';
export const nativePush: NativePush = {
  initialize: async () => false, read: async () => null, write: async () => {}, newId: () => '',
  permission: async () => ({ granted: false, canAskAgain: false }), token: async () => '', clear: async () => {},
};
export async function listenPush(_token: (value: string) => void, _tap: (kind: 'refresh' | 'tips') => void): Promise<() => void> { return () => {}; }

export async function restoreAppTips(_owner: string | null): Promise<boolean> { return false; }
export async function configureAppTips(_owner: string | null, _enabled: boolean): Promise<boolean> { return false; }
