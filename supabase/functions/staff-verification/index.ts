import { createClient } from '@supabase/supabase-js';
import { createStaffViewerHandler } from '../_shared/staff-viewer-handler.mjs';
const projectUrl = Deno.env.get('SUPABASE_URL')!;
const admin = createClient(projectUrl,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,{
  auth:{ persistSession:false,autoRefreshToken:false,detectSessionInUrl:false },
  global:{ fetch:(input,init)=>fetch(input,{ ...init,signal:AbortSignal.timeout(15000) }) },
});
Deno.serve(createStaffViewerHandler({ admin,issuer:`${projectUrl.replace(/\/$/,'')}/auth/v1`,
  secrets:{ encryptionKeyBase64:Deno.env.get('IDENTITY_ENCRYPTION_KEY'),keyVersion:Number(Deno.env.get('IDENTITY_KEY_VERSION')) },
  allowedOrigins:(Deno.env.get('VERIFICATION_ALLOWED_ORIGINS')??'').split(',').map(value=>value.trim()).filter(Boolean),
}));
