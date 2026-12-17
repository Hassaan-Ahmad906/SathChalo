import {createRequire} from 'node:module';
const {readPublicSupabaseConfig}=createRequire(import.meta.url)('../src/lib/supabase/config.ts');
const config=readPublicSupabaseConfig(process.env.EXPO_PUBLIC_SUPABASE_URL,process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
if(!config)throw Error('Public development configuration required.');
try{
  const response=await fetch(config.url+'/rest/v1/rpc/search_filtered_rides',{method:'POST',headers:{apikey:config.publishableKey,'Content-Type':'application/json'},
    body:JSON.stringify({p_from:'2090-01-02T00:00:00Z',p_until:'2090-01-03T00:00:00Z',p_max_price:150}),signal:AbortSignal.timeout(12000)});
  const passed=[401,403].includes(response.status);console.log(JSON.stringify({check:'anonymous_filtered_search_denied',passed,status:response.status}));if(!passed)process.exitCode=1;
}catch{console.log(JSON.stringify({check:'anonymous_filtered_search_denied',passed:false,reachable:false}));process.exitCode=1;}
