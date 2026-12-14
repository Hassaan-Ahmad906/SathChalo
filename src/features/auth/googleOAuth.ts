import type { SupabaseClient } from '@supabase/supabase-js';

export const universityGoogleMessage = 'Use your university Google account ending in .edu.pk.';
export const googleUnavailableMessage = 'Google sign-in is not ready yet. Use your provisioned account or contact your university reviewer.';
type Result = { ok: true; user: { id: string; email?: string } } | { ok: false; message: string };
type Browser = (url: string, redirect: string) => Promise<{ type: string; url?: string }>;

export function isUniversityGoogleEmail(email: unknown): email is string {
  if (typeof email !== 'string' || email.length > 254 || !/^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9.-]+$/.test(email)) return false;
  const [local, domain] = email.split('@');
  return !!local && !!domain && local.length <= 64 && !/^\.|\.$|\.\./.test(local)
    && /^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+edu\.pk$/.test(domain.toLowerCase());
}

export function googleRedirect(webOrigin?: string): string {
  if (!webOrigin) return 'sathchalo://auth/callback';
  const origin = new URL(webOrigin);
  // The MVP PC preview is localhost only. Do not send codes to a LAN host.
  if (origin.origin !== 'http://localhost:8083' && origin.origin !== 'http://127.0.0.1:8092') throw new Error('Unsupported sign-in origin.');
  return origin.origin + '/auth/callback';
}

export function googleCallbackCode(value: string, redirect: string): string | null {
  try {
    const url = new URL(value), expected = new URL(redirect);
    if (url.protocol !== expected.protocol || url.host !== expected.host || url.pathname !== expected.pathname
      || url.username || url.password || url.hash || url.searchParams.has('error')
      || url.searchParams.getAll('code').length !== 1) return null;
    const code = url.searchParams.get('code');
    return code && /^[A-Za-z0-9._~-]{8,512}$/.test(code) ? code : null;
  } catch { return null; }
}

export async function signInWithUniversityGoogle(client: SupabaseClient, openBrowser: Browser, redirect: string): Promise<Result> {
  let exchanged = false;
  try {
    const setup = await client.rpc('get_google_sign_in_setup');
    if (setup.error || setup.data?.enabled !== true || setup.data?.emailSuffix !== '.edu.pk') return { ok: false, message: googleUnavailableMessage };
    const { data, error } = await client.auth.signInWithOAuth({ provider: 'google', options: {
      redirectTo: redirect, skipBrowserRedirect: true, scopes: 'openid email profile', queryParams: { prompt: 'select_account' },
    } });
    if (error || !data.url) return { ok: false, message: googleUnavailableMessage };
    const url = new URL(data.url);
    const configured = new URL(process.env.EXPO_PUBLIC_SUPABASE_URL ?? '');
    if (url.origin !== configured.origin || url.pathname !== '/auth/v1/authorize' || url.username || url.password
      || url.searchParams.get('provider') !== 'google' || url.searchParams.get('redirect_to') !== redirect
      || url.searchParams.get('code_challenge_method') !== 's256' || !url.searchParams.get('code_challenge')) return { ok: false, message: googleUnavailableMessage };
    const response = await openBrowser(url.toString(), redirect);
    if (response.type !== 'success') return { ok: false, message: 'Google sign-in was cancelled. You can try again.' };
    const code = response.url ? googleCallbackCode(response.url, redirect) : null;
    if (!code) return { ok: false, message: universityGoogleMessage + ' If sign-in was interrupted, please try again.' };
    const result = await client.auth.exchangeCodeForSession(code);
    exchanged = !!result.data.session;
    if (result.error || !result.data.session || !result.data.user) return { ok: false, message: universityGoogleMessage + ' Please try again or contact your reviewer.' };
    if (!isUniversityGoogleEmail(result.data.user.email)) {
      await client.auth.signOut({ scope: 'local' });
      return { ok: false, message: universityGoogleMessage };
    }
    // Student/driver/staff privileges never come from Google metadata.
    return { ok: true, user: { id: result.data.user.id, email: result.data.user.email } };
  } catch {
    if (exchanged) await client.auth.signOut({ scope: 'local' }).catch(() => {});
    return { ok: false, message: 'Unable to finish Google sign-in. Please try again.' };
  }
}
