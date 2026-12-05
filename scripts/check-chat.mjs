// Anonymous denial checks only; no account sign-in or message mutation.
import {createRequire} from 'node:module';
const {readPublicSupabaseConfig}=createRequire(import.meta.url)('../src/lib/supabase/config.ts');
const config=readPublicSupabaseConfig(process.env.EXPO_PUBLIC_SUPABASE_URL,process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
if(!config)throw new Error('Public development Supabase configuration is required.');
const id='00000000-0000-4000-8000-000000000001';
const checks=[
 ['messages','/rest/v1/messages?select=id&limit=1'],
 ['reads','/rest/v1/chat_reads?select=booking_id&limit=1'],
 ['blocks','/rest/v1/user_blocks?select=blocker_id&limit=1'],
 ['context','/rest/v1/rpc/get_chat_context',{p_booking_id:id}],
 ['inbox','/rest/v1/rpc/list_my_chats',{p_limit:1}],
 ['history','/rest/v1/rpc/list_chat_messages',{p_booking_id:id,p_after_seq:0,p_limit:1}],
 ['send','/rest/v1/rpc/send_chat_message',{p_booking_id:id,p_client_id:id,p_body:'Synthetic denied check'}],
 ['mark_read','/rest/v1/rpc/mark_chat_read',{p_booking_id:id,p_through_seq:0}],
 ['set_block','/rest/v1/rpc/set_chat_block',{p_booking_id:id,p_operation_id:id,p_blocked:true}],
 ['channel_gate','/rest/v1/rpc/can_receive_chat_hint',{p_topic:'sathchalo:user:'+id}],
];
for(const[name,path,body]of checks){
 try{
  const r=await fetch(config.url+path,{method:body?'POST':'GET',headers:{apikey:config.publishableKey,'Content-Type':'application/json'},
   ...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(12000)});
  const passed=[401,403].includes(r.status);console.log(JSON.stringify({check:'anonymous_chat_'+name+'_denied',passed,status:r.status}));if(!passed)process.exitCode=1;
 }catch{console.log(JSON.stringify({check:'anonymous_chat_'+name+'_denied',passed:false,reachable:false}));process.exitCode=1;}
}
