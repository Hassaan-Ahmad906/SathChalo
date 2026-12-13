import {createClient} from '@supabase/supabase-js';
import {createStaffWorkflows} from '../_shared/staff-workflows.mjs';
const url=Deno.env.get('SUPABASE_URL')!;
const admin=createClient(url,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,{
  auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},
  global:{fetch:(input,init)=>fetch(input,{...init,signal:AbortSignal.timeout(12000)})},
});
Deno.serve(createStaffWorkflows({admin,issuer:url.replace(/\/$/,'')+'/auth/v1',
  allowedOrigins:(Deno.env.get('VERIFICATION_ALLOWED_ORIGINS')??'').split(',').map(v=>v.trim()).filter(Boolean)}));
