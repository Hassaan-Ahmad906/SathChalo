import type { NativePush } from './pushSession';
export const nativePush: NativePush = {
  initialize: async () => false, read: async () => null, write: async () => {}, newId: () => '',
  permission: async () => ({ granted: false, canAskAgain: false }), token: async () => '', clear: async () => {},
};
export async function listenPush(_token: (value: string) => void, _tap: () => void): Promise<() => void> { return () => {}; }
