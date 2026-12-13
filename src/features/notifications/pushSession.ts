import type { PushSetup } from './pushRepository';
export type PushPreference = { installation: string; owner: string | null; enabled: boolean; cleanup: boolean };
export type PushState = { supported: boolean; available: boolean; enabled: boolean; busy: boolean; notice: string; settings: boolean; cleanup: boolean };
export type NativePush = {
  initialize: () => Promise<boolean>;
  read: () => Promise<PushPreference | null>;
  write: (value: PushPreference) => Promise<void>;
  newId: () => string;
  permission: (ask: boolean) => Promise<{ granted: boolean; canAskAgain: boolean }>;
  token: () => Promise<string>;
  clear: () => Promise<void>;
};
type Request = (who: string, name: 'get_push_setup' | 'register_push_device' | 'unregister_push_device', installation: string | null, signal: AbortSignal, token?: string) => Promise<PushSetup | boolean>;
const initial: PushState = { supported: false, available: false, enabled: false, busy: false, notice: '', settings: false, cleanup: false };
const failure = 'Alerts could not be updated. Your inbox still works.';
// One serialized controller per app client. Tokens stay in memory, never in the
// preference store. Account changes synchronously cancel prior registration.
export function createPushSession(native: NativePush, request: Request, publish: (state: PushState) => void) {
  let state = { ...initial }, who: string | null = null, generation = 0, stopped = false;
  let queue = Promise.resolve(), abort: AbortController | null = null;
  const update = (value: Partial<PushState>) => { state = { ...state, ...value }; if (!stopped) publish(state); };
  const enqueue = (run: () => Promise<void>) => { const next = queue.then(run); queue = next.catch(() => {}); return next; };
  const rpc = async (owner: string, name: Parameters<Request>[1], proof: string | null, token?: string) => {
    const controller = new AbortController(); abort = controller; const timeout = setTimeout(() => controller.abort(), 6000);
    try { return await request(owner, name, proof, controller.signal, token); }
    finally { clearTimeout(timeout); if (abort === controller) abort = null; }
  };
  async function clean(owner: string | null, preference: PushPreference | null) {
    let complete = true;
    if (preference) {
      await native.write({ ...preference, enabled: false, cleanup: true });
      if (owner && preference.owner === owner) {
        try { await rpc(owner, 'unregister_push_device', preference.installation); } catch { complete = false; }
      }
    }
    try { await native.clear(); } catch { complete = false; }
    if (preference && complete) await native.write({ ...preference, enabled: false, cleanup: false });
    return complete;
  }
  async function reconcile(ask: boolean, suppliedToken?: string) {
    const owner = who, version = generation, current = () => !stopped && owner === who && version === generation;
    if (!owner || stopped) return;
    update({ busy: true, notice: '', settings: false });
    try {
      const supported = await native.initialize(); if (!current()) return;
      update({ supported }); if (!supported) { update({ notice: 'Install the latest Android build to use alerts.' }); return; }
      let preference = await native.read(); if (!current()) return;
      if (preference && preference.owner !== owner) {
        preference = { ...preference, owner, enabled: false, cleanup: true }; await native.write(preference);
        if (!current()) return;
      }
      if (preference?.cleanup) {
        const complete = await clean(owner, preference); if (!current()) return;
        update({ cleanup: !complete });
        if (!complete) { update({ notice: 'Reconnect to finish switching off alerts.' }); return; }
        preference = { ...preference, enabled: false, cleanup: false };
      }
      const setup = await rpc(owner, 'get_push_setup', preference?.installation ?? null) as PushSetup;
      if (!current()) return; update({ available: setup.available, enabled: false });
      if (!setup.available) return;
      if (!ask && !preference?.enabled) return;
      const permission = await native.permission(ask); if (!current()) return;
      if (!permission.granted) {
        if (preference?.enabled) {
          const complete = await clean(owner, preference); if (!current()) return;
          update({ cleanup: !complete });
        }
        if (current()) update({ notice: 'Allow notifications in Android settings to receive alerts.', settings: !permission.canAskAgain });
        return;
      }
      preference ??= { installation: native.newId(), owner, enabled: false, cleanup: false };
      // Save the proof before a potentially committed/uncertain registration so
      // logout or the next launch can revoke it even if its response is lost.
      if (!preference.enabled) { await native.write({ ...preference, cleanup: true }); if (!current()) return; }
      const token = suppliedToken ?? await native.token(); if (!current()) return;
      await rpc(owner, 'register_push_device', preference.installation, token); if (!current()) return;
      await native.write({ ...preference, owner, enabled: true, cleanup: false }); if (current()) update({ enabled: true });
    } catch { if (current()) update({ enabled: false, notice: failure }); }
    finally { if (current()) update({ busy: false }); }
  }
  async function disable() {
    const owner = who, version = ++generation; abort?.abort();
    update({ enabled: false, busy: true, notice: '', settings: false });
    return enqueue(async () => {
      let complete = false;
      try {
        complete = await clean(owner, await native.read());
      } catch { try { await native.clear(); } catch {} }
      if (!stopped && version === generation) update({ busy: false, cleanup: !complete, notice: complete ? '' : 'Reconnect to finish switching off alerts.' });
    });
  }
  return {
    setAccount(owner: string | null) {
      who = owner; generation++; abort?.abort(); update({ ...initial });
      return enqueue(async () => {
        if (owner !== who || stopped) return;
        if (owner) await reconcile(false);
        else { const p = await native.read(); if (p?.enabled || p?.cleanup) await clean(null, p); }
      }).catch(() => {});
    },
    refresh: () => enqueue(() => reconcile(false)),
    enable: () => enqueue(() => reconcile(true)),
    tokenChanged: (token: string) => enqueue(() => reconcile(false, token)),
    disable,
    stop() { stopped = true; generation++; abort?.abort(); },
  };
}
