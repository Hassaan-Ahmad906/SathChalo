import type { SupabaseClient } from '@supabase/supabase-js';
import { isUniversityGoogleEmail } from './googleOAuth';
export const emailUnavailable = 'Email registration is temporarily unavailable. Continue with Google or contact your reviewer.';
type Result = { ok: true } | { ok: false; message: string };
type Confirmed = { ok: true; user: { id: string; email: string } } | { ok: false; message: string };
const suffixError = { ok: false as const, message: 'Use your university email ending in .edu.pk.' };
async function enabled(client: SupabaseClient) {
  const r = await client.rpc('get_email_sign_up_setup');
  return !r.error && r.data?.enabled === true && r.data?.emailSuffix === '.edu.pk';
}
export async function beginEmailSignup(client: SupabaseClient, email: string, password: string): Promise<Result> {
  email = email.trim();
  if (!isUniversityGoogleEmail(email)) return suffixError;
  if (password.length < 12 || password.length > 128) return { ok: false, message: 'Use a password between 12 and 128 characters.' };
  try {
    if (!await enabled(client)) return { ok: false, message: emailUnavailable };
    const r = await client.auth.signUp({ email, password });
    // Confirmation must be enabled at the provider. Never accept autoconfirm.
    if (r.data.session) { await client.auth.signOut({ scope: 'local' }); return { ok: false, message: emailUnavailable }; }
    if (r.error) return { ok: false, message: r.error.status === 429 ? 'Please wait before requesting another email.' : 'We could not send confirmation. Try again later or use Google.' };
    // Same result for new/previous addresses; do not reveal account existence.
    return { ok: true };
  } catch { return { ok: false, message: 'Check your connection and try again.' }; }
}
export async function confirmEmailSignup(client: SupabaseClient, email: string, token: string): Promise<Confirmed> {
  email = email.trim(); token = token.trim();
  if (!isUniversityGoogleEmail(email)) return suffixError;
  if (!/^\d{6,10}$/.test(token)) return { ok: false, message: 'Enter the confirmation code from your university inbox.' };
  try {
    const r = await client.auth.verifyOtp({ email, token, type: 'email' });
    if (r.error || !r.data.session || !r.data.user) {
      if (r.data.session) await client.auth.signOut({ scope: 'local' });
      return { ok: false, message: r.error?.code === 'otp_expired' ? 'That code could not be confirmed: it is invalid or expired. Request a new code.' : 'That code could not be confirmed. Check it or request a new code.' };
    }
    if (!r.data.user.email_confirmed_at || !isUniversityGoogleEmail(r.data.user.email) || r.data.user.email.toLowerCase() !== email.toLowerCase()) {
      await client.auth.signOut({ scope: 'local' }); return suffixError;
    }
    return { ok: true, user: { id: r.data.user.id, email: r.data.user.email } };
  } catch { return { ok: false, message: 'Confirmation could not finish. Please try again.' }; }
}
export async function resendSignupCode(client: SupabaseClient, email: string): Promise<Result> {
  if (!isUniversityGoogleEmail(email.trim())) return suffixError;
  try {
    if (!await enabled(client)) return { ok: false, message: emailUnavailable };
    const r = await client.auth.resend({ type: 'signup', email: email.trim() });
    return r.error ? { ok: false, message: 'Please wait before requesting another code.' } : { ok: true };
  } catch { return { ok: false, message: 'Check your connection and try again.' }; }
}
