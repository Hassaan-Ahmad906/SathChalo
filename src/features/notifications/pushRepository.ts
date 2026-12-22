import type { SupabaseClient } from '@supabase/supabase-js';
export type PushSetup = { available: boolean; registered: boolean };
export class PushError extends Error { constructor() { super('Alerts could not be updated. Your inbox still works.'); } }
export async function pushRequest(client: SupabaseClient, who: string, name: 'get_push_setup' | 'register_push_device' | 'unregister_push_device',
  installation: string | null, signal: AbortSignal, token?: string): Promise<PushSetup | boolean> {
  const session = await client.auth.getSession();
  if (signal.aborted || session.error || session.data.session?.user.id !== who) throw new PushError();
  if (installation !== null && !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(installation)) throw new PushError();
  if (name !== 'get_push_setup' && installation === null) throw new PushError();
  if (name === 'register_push_device' && (typeof token !== 'string' || !/^[A-Za-z0-9_:/+=.-]{32,4096}$/.test(token))) throw new PushError();
  try {
    // Bind this request to the checked session, even if another account signs in
    // while the SDK is obtaining headers. No actor identity comes from JSON.
    const result = await client.rpc(name, { p_installation: installation, ...(name === 'register_push_device' ? { p_token: token } : {}) })
      .setHeader('Authorization', 'Bearer ' + session.data.session.access_token).abortSignal(signal);
    if (result.error || !result.data || typeof result.data !== 'object') throw new PushError();
    if (name === 'get_push_setup') {
      if (typeof result.data.available !== 'boolean' || typeof result.data.registered !== 'boolean') throw new PushError();
      return { available: result.data.available, registered: result.data.registered };
    }
    if (result.data.registered !== (name === 'register_push_device')) throw new PushError();
    return result.data.registered;
  } catch { throw new PushError(); }
}
