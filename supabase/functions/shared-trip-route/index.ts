import {createClient} from '@supabase/supabase-js';
import {createSharedTripRoute} from '../_shared/shared-trip-route.mjs';
const admin=createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},global:{fetch:(input:RequestInfo|URL,init?:RequestInit)=>fetch(input,{...init,signal:AbortSignal.timeout(8000)})}});
Deno.serve(createSharedTripRoute({admin,apiKey:Deno.env.get('ORS_API_KEY')??'',allowedOrigins:(Deno.env.get('MAP_ALLOWED_ORIGINS')??Deno.env.get('VERIFICATION_ALLOWED_ORIGINS')??'').split(',').map(v=>v.trim()).filter(Boolean)}));
