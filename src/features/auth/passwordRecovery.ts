import type { SupabaseClient } from '@supabase/supabase-js';
import { isUniversityGoogleEmail } from './googleOAuth';
type Result = { ok: true } | { ok: false; message: string };
const universityError = { ok: false as const, message: 'Use your university email ending in .edu.pk.' };
// Caller supplies a transient, non-persisted client; never use the main client.
export async function requestPasswordRecovery(client: SupabaseClient, email: string): Promise<Result> {
  try {
    if (!isUniversityGoogleEmail(email.trim())) return universityError;
    const r = await client.auth.resetPasswordForEmail(email.trim());
    return r.error ? { ok: false, message: 'Please wait before requesting another code, or contact your reviewer.' } : { ok: true };
  } catch { return { ok: false, message: 'Check your connection and try again.' }; }
  finally { await client.auth.dispose(); }
}
export async function completePasswordRecovery(client: SupabaseClient, email: string, token: string, password: string): Promise<Result> {
  try {
    if (!isUniversityGoogleEmail(email.trim())) return universityError;
    if (!/^\d{6,10}$/.test(token.trim())) return { ok: false, message: 'Enter the code from your university inbox.' };
    if (password.length < 12 || password.length > 128) return { ok: false, message: 'Use a password between 12 and 128 characters.' };
    const r = await client.auth.verifyOtp({ email: email.trim(), token: token.trim(), type: 'recovery' });
    if (r.error || !r.data.session || !r.data.user) return { ok: false, message: 'That code is invalid or has expired. Request a new code.' };
    if (!r.data.user.email_confirmed_at || !isUniversityGoogleEmail(r.data.user.email) || r.data.user.email.toLowerCase() !== email.trim().toLowerCase()) return universityError;
    const changed = await client.auth.updateUser({ password });
    return changed.error ? { ok: false, message: 'Password could not be changed. Request a new code or contact your reviewer.' } : { ok: true };
  } catch { return { ok: false, message: 'Reset could not finish. Request a new code before trying again.' }; }
  finally {
    // Even partial failure must not retain a recovery login or grant portal access.
    await client.auth.signOut({ scope: 'local' }).catch(() => {});
    await client.auth.dispose();
  }
}
