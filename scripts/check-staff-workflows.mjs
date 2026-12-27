import {createRequire} from 'node:module';
const {readPublicSupabaseConfig}=createRequire(import.meta.url)('../src/lib/supabase/config.ts');
const config=readPublicSupabaseConfig(process.env.EXPO_PUBLIC_SUPABASE_URL,process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
if(!config)throw Error('Public development configuration required.');
const id=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
const probes=[['coverage','get_staff_coverage',{p_actor:id(7),p_mfa:true}],['members','get_campus_members',{p_actor:id(7),p_mfa:true,p_campus:id(21),p_query:'',p_after:null}],['member','get_campus_member',{p_actor:id(7),p_mfa:true,p_user:id(1)}],['control','control_campus_member',{p_actor:id(7),p_mfa:true,p_operation:id(1000),p_user:id(1),p_action:'suspend',p_reason:'Synthetic anonymous denial probe.'}],['directory','get_campus_staff_directory',{p_actor:id(7),p_mfa:true,p_campus:id(21)}],['resolve_member','resolve_member_control',{p_actor:id(7),p_mfa:true,p_operation:id(1000)}],['own_profile','get_my_trip_profile',{}],['own_notices','get_my_staff_notices',{}],['notices','get_my_moderation',{}],['appeal','submit_moderation_appeal',{p_decision:id(81),p_operation:id(800),p_details:'Synthetic authorization probe.'}],
  ['dashboard','get_campus_dashboard',{p_actor:id(7),p_mfa:true,p_campus:id(21)}],
  ['review','review_report',{p_actor:id(7),p_mfa:true,p_report:id(81),p_operation:id(700),p_action:'warn',p_reason:'Synthetic authorization probe.'}],
  ['system','get_system_staff',{p_actor:id(7),p_mfa:true}],['resolve','resolve_staff_workflow',{p_actor:id(7),p_mfa:true,p_operation:id(700),p_kind:'report'}]];
for(const [name,rpc,body] of probes){try{
  const r=await fetch(config.url+'/rest/v1/rpc/'+rpc,{method:'POST',headers:{apikey:config.publishableKey,'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(12000)});
  const passed=[401,403].includes(r.status);console.log(JSON.stringify({check:'anonymous_staff_'+name+'_denied',passed,status:r.status}));if(!passed)process.exitCode=1;
}catch{console.log(JSON.stringify({check:'anonymous_staff_'+name+'_denied',passed:false,reachable:false}));process.exitCode=1;}}
for(const [name,body,headers,status] of [['missing_session',{operation:'campuses',role:'university_admin'},{},401],
  ['foreign_origin',{operation:'campuses',role:'university_admin'},{origin:'https://example.test'},403],
  ['forged_authority',{operation:'system',actorId:id(7),mfaVerified:true},{},400]]){try{
  const r=await fetch(config.url+'/functions/v1/staff-workflows',{method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(body),signal:AbortSignal.timeout(12000)});
  const passed=r.status===status;console.log(JSON.stringify({check:'staff_endpoint_'+name+'_denied',passed,status:r.status}));if(!passed)process.exitCode=1;
}catch{console.log(JSON.stringify({check:'staff_endpoint_'+name+'_denied',passed:false,reachable:false}));process.exitCode=1;}}
