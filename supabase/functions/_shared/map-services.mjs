const point=p=>p&&typeof p==='object'&&!Array.isArray(p)&&Object.keys(p).every(k=>['latitude','longitude'].includes(k))&&Number.isFinite(p.latitude)&&Math.abs(p.latitude)<=90&&Number.isFinite(p.longitude)&&Math.abs(p.longitude)<=180;
const clean=s=>typeof s==='string'&&s.trim().length>=2&&s.length<=240&&!/[\x00-\x1f\x7f]/.test(s);
class Failure extends Error{constructor(status){super('Map service unavailable');this.status=status;}}
async function jsonBounded(source,limit){
 if(Number(source.headers.get('content-length')??0)>limit||!source.body)throw new Failure(400);
 const reader=source.body.getReader(),chunks=[];let total=0;
 try{for(;;){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>limit){await reader.cancel();throw new Failure(400);}chunks.push(value);}}
 finally{reader.releaseLock();}
 const bytes=new Uint8Array(total);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength;}
 try{return JSON.parse(new TextDecoder().decode(bytes));}catch{throw new Failure(400);}
}
function input(v){
 if(!v||typeof v!=='object'||Array.isArray(v))throw new Failure(400);
 const allowed={search:['action','query'],reverse:['action','point'],route:['action','points','mode'],status:['action']}[v.action];
 if(!allowed||Object.keys(v).some(k=>!allowed.includes(k)))throw new Failure(400);
 if(v.action==='search'&&(!clean(v.query)||v.query.trim().length<3||v.query.length>120))throw new Failure(400);
 if(v.action==='reverse'&&!point(v.point))throw new Failure(400);
 if(v.action==='route'){
  if(!['fastest','shortest'].includes(v.mode)||!Array.isArray(v.points)||v.points.length<2||v.points.length>10||!v.points.every(point))throw new Failure(400);
  v={...v,points:v.points.filter((p,i)=>i===0||p.latitude!==v.points[i-1].latitude||p.longitude!==v.points[i-1].longitude)};
  if(v.points.length<2)throw new Failure(400);
 }
 return v;
}
export function parsePlaces(data,chosen){
 if(!Array.isArray(data?.features)||data.features.length>10)throw new Failure(502);
 return data.features.slice(0,5).flatMap(f=>{
  const p={latitude:f?.geometry?.coordinates?.[1],longitude:f?.geometry?.coordinates?.[0]},label=f?.properties?.label??f?.properties?.name;
  return f?.geometry?.type==='Point'&&point(p)&&clean(label)?[{...(chosen??p),label:label.trim().replace(/\s+/g,' ').slice(0,120).trim()}]:[];
 });
}
export function parseRoute(data,mode){
 const f=data?.features?.[0],summary=f?.properties?.summary,c=f?.geometry?.coordinates;
 if(f?.geometry?.type!=='LineString'||!Array.isArray(c)||c.length<2||c.length>15000||!Number.isFinite(summary?.distance)||summary.distance<=0||summary.distance>3000000||!Number.isFinite(summary?.duration)||summary.duration<=0||summary.duration>604800)throw new Failure(502);
 const points=c.map(p=>{const q={longitude:p?.[0],latitude:p?.[1]};if(!Array.isArray(p)||p.length<2||p.length>3||!point(q))throw new Failure(502);return q;});
 return{points,distanceKm:summary.distance/1000,durationSeconds:summary.duration,mode,provider:'openrouteservice'};
}
/** @param {{admin: object, apiKey: string, allowedOrigins?: string[], fetcher?: typeof fetch}} options */
export function createMapServices({admin,apiKey,allowedOrigins=[],fetcher=fetch}){
 const origins=new Set(allowedOrigins);
 return async req=>{
  const origin=req.headers.get('origin'),headers={'Content-Type':'application/json','Cache-Control':'no-store','Vary':'Origin',...(origin&&origins.has(origin)?{'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Headers':'authorization,apikey,content-type,x-client-info','Access-Control-Allow-Methods':'POST,OPTIONS'}:{})};
  const reply=(status,result)=>new Response(JSON.stringify(result),{status,headers});
  try{
   if(origin&&!origins.has(origin))throw new Failure(403);
   if(req.method==='OPTIONS')return new Response(null,{status:204,headers});
   if(req.method!=='POST')throw new Failure(405);
   const bearer=req.headers.get('authorization');if(!bearer||bearer.length>8192||!/^Bearer [A-Za-z0-9._-]+$/.test(bearer))throw new Failure(401);
   const i=input(await jsonBounded(req,8192));
   const {data,error}=await admin.auth.getUser(bearer.slice(7)),user=data?.user;
   if(error||!user||!/^[0-9a-f-]{36}$/i.test(user.id)||user.deleted_at||(user.banned_until&&Date.parse(user.banned_until)>Date.now()))throw new Failure(401);
   const access=await admin.rpc('reserve_map_service',{p_actor:user.id,p_action:'status'});if(access.error||access.data!==true)throw new Failure(403);
   if(i.action==='status')return reply(200,{available:!!apiKey,provider:'openrouteservice'});
   if(!apiKey)throw new Failure(503);
   const budget=await admin.rpc('reserve_map_service',{p_actor:user.id,p_action:i.action});if(budget.error||budget.data!==true)throw new Failure(429);
   const route=i.action==='route',url=new URL(route?'https://api.openrouteservice.org/v2/directions/driving-car/geojson':i.action==='reverse'?'https://api.openrouteservice.org/geocode/reverse':'https://api.openrouteservice.org/geocode/autocomplete');
   if(!route){url.searchParams.set('size',i.action==='reverse'?'1':'5');url.searchParams.set('boundary.country','PAK');if(i.action==='reverse'){url.searchParams.set('point.lat',String(i.point.latitude));url.searchParams.set('point.lon',String(i.point.longitude));}else url.searchParams.set('text',i.query.trim());}
   const upstream=await fetcher(url.toString(),{method:route?'POST':'GET',redirect:'error',signal:AbortSignal.timeout(12000),headers:{Authorization:apiKey,'Content-Type':'application/json','User-Agent':'SathChalo-Academic/0.1'},...(route?{body:JSON.stringify({coordinates:i.points.map(p=>[p.longitude,p.latitude]),preference:i.mode,instructions:false,geometry_simplify:true})}:{})});
   if(!upstream.ok)throw new Failure(503);
   const raw=await jsonBounded(upstream,1500000);return reply(200,route?parseRoute(raw,i.mode):parsePlaces(raw,i.action==='reverse'?i.point:undefined));
  }catch(e){const status=e instanceof Failure?e.status:503;return reply(status,{message:status===401?'Sign in to use maps.':status===403?'Current student approval is required.':status===400?'Check the selected locations.':'Map search and directions are temporarily unavailable.'});}
 };
}
