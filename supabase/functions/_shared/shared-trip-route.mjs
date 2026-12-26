import {jsonBounded,parseRoute} from './map-services.mjs';
const uuid=value=>typeof value==='string'&&/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(value);
class Failure extends Error{constructor(status){super('Trip route unavailable');this.status=status;}}
/** @param {{admin: object, apiKey: string, allowedOrigins?: string[], fetcher?: typeof fetch}} options */
export function createSharedTripRoute({admin,apiKey,allowedOrigins=[],fetcher=fetch}){
 return async request=>{
  const origin=request.headers.get('origin'),allowed=!origin||allowedOrigins.includes(origin),headers={'Content-Type':'application/json','Cache-Control':'no-store',Vary:'Origin',...(origin&&allowed?{'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Headers':'authorization,apikey,content-type,x-client-info','Access-Control-Allow-Methods':'POST,OPTIONS'}:{})};
  const reply=(status,value)=>new Response(JSON.stringify(value),{status,headers});let job=null;
  async function rpc(name,args){const result=await admin.rpc(name,args);if(result.error)throw new Failure(result.error.code==='42501'?403:result.error.code==='40001'?409:503);return result.data;}
  try{
   if(!allowed)throw new Failure(403);if(request.method==='OPTIONS')return new Response(null,{status:204,headers});if(request.method!=='POST')throw new Failure(405);
   const bearer=request.headers.get('authorization');if(!bearer||bearer.length>8192||!/^Bearer [A-Za-z0-9._-]+$/.test(bearer))throw new Failure(401);
   const input=await jsonBounded(request,8192);if(!input||typeof input!=='object'||Array.isArray(input)||Object.keys(input).some(k=>k!=='rideId')||!uuid(input.rideId))throw new Failure(400);
   const {data,error}=await admin.auth.getUser(bearer.slice(7)),user=data?.user;if(error||!uuid(user?.id)||user.deleted_at||(user.banned_until&&Date.parse(user.banned_until)>Date.now()))throw new Failure(401);
   const id=crypto.randomUUID(),context=await rpc('reserve_trip_route',{p_actor:user.id,p_ride_id:input.rideId,p_request_id:id});
   if(context?.snapshot)return reply(200,context.snapshot);if(context?.pending)return reply(202,{pending:true});if(context?.unmapped)return reply(200,{unmapped:true});
   job={ride:input.rideId,id};if(!apiKey)throw new Failure(503);
   const points=context?.points;if(!Array.isArray(points)||points.length<2||points.length>10||points.some(p=>!Number.isFinite(p?.latitude)||Math.abs(p.latitude)>90||!Number.isFinite(p?.longitude)||Math.abs(p.longitude)>180))throw new Failure(503);
   const stops=points.filter((p,i)=>i===0||p.latitude!==points[i-1].latitude||p.longitude!==points[i-1].longitude);if(stops.length<2)throw new Failure(400);
   const results=await Promise.allSettled(['fastest','shortest'].map(async mode=>{
    if(request.signal.aborted)throw new Failure(503);const budget=await rpc('reserve_map_service',{p_actor:user.id,p_action:'route'});if(budget!==true)throw new Failure(429);
    const response=await fetcher('https://api.heigit.org/openrouteservice/v2/directions/driving-car/geojson',{method:'POST',redirect:'error',signal:AbortSignal.any([request.signal,AbortSignal.timeout(12000)]),headers:{Authorization:apiKey,'Content-Type':'application/json'},body:JSON.stringify({coordinates:stops.map(p=>[p.longitude,p.latitude]),preference:mode,instructions:false,geometry_simplify:true})});
    if(!response.ok)throw new Failure(503);return parseRoute(await jsonBounded(response,1500000),mode);
   }));
   if(results[0].status!=='fulfilled')throw results[0].reason;
   if(request.signal.aborted)throw new Failure(503);
   const snapshot=await rpc('commit_trip_route',{p_actor:user.id,p_ride_id:input.rideId,p_request_id:id,p_fastest:results[0].value,p_shortest:results[1].status==='fulfilled'?results[1].value:null});job=null;return reply(200,snapshot);
  }catch(error){const status=error instanceof Failure?error.status:503;return reply(status,{message:status===401?'Sign in to follow this trip.':status===403?'This trip is no longer available to your account.':'The shared route is temporarily unavailable.'});}
  finally{if(job)try{await admin.rpc('abort_trip_route',{p_ride_id:job.ride,p_request_id:job.id});}catch{}}
 };
}
