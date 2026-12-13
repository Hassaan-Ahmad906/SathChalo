import {createRequire} from 'node:module';
const {readPublicSupabaseConfig}=createRequire(import.meta.url)('../src/lib/supabase/config.ts');
const config=readPublicSupabaseConfig(process.env.EXPO_PUBLIC_SUPABASE_URL,process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
if(!config)throw Error('Public development configuration required.');
const id=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
const checks=[['read','get_trip_feedback',{p_booking_id:id(61)}],['rating','submit_rating',{p_booking_id:id(61),p_operation_id:id(500),p_score:5,p_comment:null}],
  ['report','submit_report',{p_booking_id:id(61),p_operation_id:id(600),p_category:'other',p_details:'Synthetic authorization probe.'}],
  ['ranking','recommend_rides_with_feedback',{p_from:'2090-01-01T00:00:00Z',p_until:'2090-01-03T00:00:00Z'}]];
for(const [name,rpc,body] of checks){
  try{const result=await fetch(config.url+'/rest/v1/rpc/'+rpc,{method:'POST',headers:{apikey:config.publishableKey,'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(12000)});
    const passed=[401,403].includes(result.status);console.log(JSON.stringify({check:'anonymous_feedback_'+name+'_denied',passed,status:result.status}));if(!passed)process.exitCode=1;
  }catch{console.log(JSON.stringify({check:'anonymous_feedback_'+name+'_denied',passed:false,reachable:false}));process.exitCode=1;}
}
