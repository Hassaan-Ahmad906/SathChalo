import { createClient } from '@supabase/supabase-js';
import jpeg from 'jpeg-js';
import { createVerificationHandler } from '../_shared/verification-handler.mjs';

// Supabase supplies these server environment values. Never copy them to Expo.
const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  global: { fetch: (input, init) => fetch(input, { ...init, signal: AbortSignal.timeout(15000) }) },
});
Deno.serve(createVerificationHandler({
  admin,
  jpeg,
  secrets: {
    encryptionKeyBase64: Deno.env.get('IDENTITY_ENCRYPTION_KEY'),
    digestKeyBase64: Deno.env.get('IDENTITY_DIGEST_KEY'),
    keyVersion: Number(Deno.env.get('IDENTITY_KEY_VERSION')),
  },
  allowedOrigins: (Deno.env.get('VERIFICATION_ALLOWED_ORIGINS') ?? '').split(',').map((value) => value.trim()).filter(Boolean),
  reportFailure: (failure: { stage: string; status: number }) => console.error(JSON.stringify({ event: 'student_verification_failed', ...failure })),
}));
