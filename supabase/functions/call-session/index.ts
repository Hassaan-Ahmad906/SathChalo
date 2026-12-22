import { createClient } from '@supabase/supabase-js';
import { createCallHandler } from '../_shared/call-handler.mjs';
import { createCallMedia } from '../_shared/call-media.ts';

const projectUrl = Deno.env.get('SUPABASE_URL')!;
const options = {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  global: { fetch: (input: RequestInfo | URL, init?: RequestInit) => fetch(input, { ...init, signal: AbortSignal.timeout(5000) }) },
};
const admin = createClient(projectUrl, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, options);
Deno.serve(createCallHandler({
  admin, media: createCallMedia(),
  userClient: (bearer: string) => createClient(projectUrl, Deno.env.get('SUPABASE_ANON_KEY')!, {
    ...options, global: { ...options.global, headers: { Authorization: 'Bearer ' + bearer } },
  }),
  allowedOrigins: (Deno.env.get('CALL_ALLOWED_ORIGINS') ?? Deno.env.get('VERIFICATION_ALLOWED_ORIGINS') ?? '')
    .split(',').map(value => value.trim()).filter(Boolean),
}));
