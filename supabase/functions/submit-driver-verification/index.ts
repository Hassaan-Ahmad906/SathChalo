import { createClient } from '@supabase/supabase-js';
import jpeg from 'jpeg-js';
import { createDriverUploadHandler } from '../_shared/driver-upload-handler.mjs';
const admin=createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,{
  auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},
  global:{fetch:(input,init)=>fetch(input,{...init,signal:AbortSignal.timeout(15000)})},
});
Deno.serve(createDriverUploadHandler({admin,jpeg,
  secrets:{encryptionKeyBase64:Deno.env.get('IDENTITY_ENCRYPTION_KEY'),keyVersion:Number(Deno.env.get('IDENTITY_KEY_VERSION'))},
  allowedOrigins:(Deno.env.get('VERIFICATION_ALLOWED_ORIGINS')??'').split(',').map(value=>value.trim()).filter(Boolean),
  reportFailure:(failure:{stage:string;status:number})=>console.error(JSON.stringify({event:'driver_verification_failed',...failure})),
}));
