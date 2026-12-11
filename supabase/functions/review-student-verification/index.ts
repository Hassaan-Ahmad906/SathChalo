import { createClient } from '@supabase/supabase-js';
import { createStaffReviewHandler } from '../_shared/staff-review-handler.mjs';

const projectUrl = Deno.env.get('SUPABASE_URL')!;
const admin = createClient(projectUrl, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  global: { fetch: (input, init) => fetch(input, { ...init, signal: AbortSignal.timeout(15000) }) },
});
Deno.serve(createStaffReviewHandler({
  admin,
  issuer: `${projectUrl.replace(/\/$/, '')}/auth/v1`,
  allowedOrigins: (Deno.env.get('VERIFICATION_ALLOWED_ORIGINS') ?? '').split(',').map((value) => value.trim()).filter(Boolean),
}));
