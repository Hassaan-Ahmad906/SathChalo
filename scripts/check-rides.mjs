// Public reachability/denial checks only. Never creates a ride or authenticates
// a test account. Authenticated behavior is exercised in isolated SQL tests.
import { createRequire } from 'node:module';
const { readPublicSupabaseConfig }=createRequire(import.meta.url)('../src/lib/supabase/config.ts');
const config=readPublicSupabaseConfig(process.env.EXPO_PUBLIC_SUPABASE_URL,process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
if(!config)throw new Error('Configure the public development Supabase values; no values were printed.');
const id='00000000-0000-4000-8000-000000000001';
const checks=[
  {name:'anonymous_rides_denied',path:'/rest/v1/rides?select=id&limit=1'},
  {name:'anonymous_pickups_denied',path:'/rest/v1/pickup_points?select=id&limit=1'},
  {name:'anonymous_bookings_denied',path:'/rest/v1/bookings?select=id&limit=1'},
  {name:'anonymous_notifications_denied',path:'/rest/v1/notifications?select=id&limit=1'},
  {name:'anonymous_publication_denied',path:'/rest/v1/rpc/publish_ride',body:{p_operation_id:id,p_vehicle_id:id,p_origin:'Public library',p_destination:'Campus gate',p_departure_at:'2090-01-01T00:00:00Z',p_seats:1,p_contribution:0,p_pickups:[{label:'Public library entrance'}]}},
  {name:'anonymous_discovery_denied',path:'/rest/v1/rpc/search_rides',body:{p_from:'2090-01-01T00:00:00Z',p_until:'2090-01-02T00:00:00Z',p_destination:'',p_limit:1}},
  {name:'anonymous_recommendations_denied',path:'/rest/v1/rpc/recommend_rides',body:{p_from:'2090-01-01T00:00:00Z',p_until:'2090-01-02T00:00:00Z',p_limit:1}},
  {name:'anonymous_ride_map_denied',path:'/rest/v1/rpc/get_ride_map',body:{p_ride_id:id}},
  {name:'anonymous_discovery_map_denied',path:'/rest/v1/rpc/get_discovery_map',body:{p_from:'2090-01-01T00:00:00Z',p_until:'2090-01-02T00:00:00Z',p_destination:'',p_ride_ids:[id]}},
  {name:'anonymous_booking_request_denied',path:'/rest/v1/rpc/request_booking',body:{p_operation_id:id,p_ride_id:id,p_pickup_id:id}},
  ...['accept','reject','cancel'].map(action=>({name:`anonymous_booking_${action}_denied`,path:`/rest/v1/rpc/${action}_booking`,body:{p_operation_id:id,p_booking_id:id}})),
  ...['start','complete','cancel'].map(action=>({name:`anonymous_trip_${action}_denied`,path:`/rest/v1/rpc/${action}_ride`,body:{p_operation_id:id,p_ride_id:id}})),
  {name:'anonymous_trip_list_denied',path:'/rest/v1/rpc/list_my_trips',body:{p_history:false,p_limit:1}},
  {name:'anonymous_ride_detail_denied',path:'/rest/v1/rpc/get_ride',body:{p_ride_id:id}},
  {name:'anonymous_operation_resolution_denied',path:'/rest/v1/rpc/resolve_ride_operation',body:{p_operation_id:id,p_kind:'booking'}},
];
for(const check of checks){
  try{
    const response=await fetch(config.url+check.path,{method:check.body?'POST':'GET',
      headers:{apikey:config.publishableKey,'Content-Type':'application/json'},
      ...(check.body?{body:JSON.stringify(check.body)}:{}),signal:AbortSignal.timeout(12000)});
    const passed=[401,403].includes(response.status);
    console.log(JSON.stringify({check:check.name,passed,status:response.status}));if(!passed)process.exitCode=1;
  }catch{console.log(JSON.stringify({check:check.name,passed:false,reachable:false}));process.exitCode=1;}
}
