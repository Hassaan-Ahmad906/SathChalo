import { createClient } from '@supabase/supabase-js';
import { createPushWorker } from '../_shared/push-worker.mjs';
import { createFcmSender } from '../_shared/fcm-sender.mjs';
function privateSender() {
  try { return createFcmSender({ serviceAccount: JSON.parse(Deno.env.get('FCM_SERVICE_ACCOUNT_JSON') ?? '') }); }
  catch { throw new Error('Push server configuration is unavailable.'); }
}
const admin=createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,{
  auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},
  global:{fetch:(input,init)=>fetch(input,{...init,signal:AbortSignal.timeout(4000)})},
});
Deno.serve(createPushWorker({admin,sender:privateSender()}));
