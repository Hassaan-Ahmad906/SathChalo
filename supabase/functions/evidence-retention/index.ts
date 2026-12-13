import {createClient} from '@supabase/supabase-js';
import {createEvidenceRetention} from '../_shared/evidence-retention.mjs';
const admin=createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,{
  auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},
  global:{fetch:(input,init)=>fetch(input,{...init,signal:AbortSignal.timeout(5000)})},
});
Deno.serve(createEvidenceRetention({admin}));
