import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createMapServices,parsePlaces,parseRoute} from '../functions/_shared/map-services.mjs';
const actor='00000000-0000-4000-8000-000000000001',pin={latitude:31.5,longitude:74.3},other={latitude:31.6,longitude:74.4};
function fixture(options={}){
 const calls=[],upstream=[];const handler=createMapServices({apiKey:options.noKey?'':'synthetic_server_key',allowedOrigins:['http://localhost:8083'],admin:{auth:{getUser:async()=>({data:{user:{id:actor}},error:options.badUser?{}:null})},rpc:async(name,args)=>{calls.push({name,args});return{data:args.p_action==='status'?!options.denied:!options.quota,error:null};}},fetcher:async(url,init)=>{upstream.push({url,init});if(options.fail)throw Error('SECRET PROVIDER DETAIL');return new Response(JSON.stringify(options.response??{features:[{geometry:{type:'Point',coordinates:[74,31]},properties:{label:'Public library',secret:'private'}}]}));}});
 const request=(body,extra={})=>handler(new Request('https://example.invalid/map-services',{method:'POST',headers:{authorization:'Bearer synthetic.token',origin:'http://localhost:8083','Content-Type':'application/json',...extra},body:JSON.stringify(body)}));
 return{calls,upstream,request,handler};
}
test('map gateway requires live authentication and current student approval before consuming provider quota',async()=>{
 for(const config of [{badUser:true},{denied:true}]){const f=fixture(config),r=await f.request({action:'search',query:'Campus'});assert.equal(r.status,config.badUser?401:403);assert.equal(f.upstream.length,0);assert.ok(!JSON.stringify(await r.json()).includes('synthetic_server_key'));}
 const f=fixture();assert.equal((await f.request({action:'status'},{authorization:''})).status,401);assert.equal(f.calls.length,0);
});
test('CORS exact allowlist, preflight, method and bounded JSON reject early',async()=>{
 const f=fixture();assert.equal((await f.request({action:'status'},{origin:'https://evil.invalid'})).status,403);
 assert.equal((await f.handler(new Request('https://example.invalid',{method:'GET'}))).status,405);
 const pre=await f.handler(new Request('https://example.invalid',{method:'OPTIONS',headers:{origin:'http://localhost:8083'}}));assert.equal(pre.status,204);assert.equal(pre.headers.get('Access-Control-Allow-Origin'),'http://localhost:8083');
 assert.equal((await f.request({action:'search',query:'x'.repeat(9000)})).status,400);assert.equal(f.calls.length,0);
});
test('missing secret and quota exhaustion fail closed without any provider call',async()=>{
 for(const config of [{noKey:true},{quota:true}]){const f=fixture(config),r=await f.request({action:'search',query:'Campus'});assert.equal(r.status,config.noKey?503:429);assert.equal(f.upstream.length,0);}
 const f=fixture({noKey:true});assert.deepEqual(await(await f.request({action:'status'})).json(),{available:false,provider:'openrouteservice'});assert.equal(f.calls.length,1);
});
test('place lookup uses fixed HTTPS provider, Pakistan scope and a server-only header key',async()=>{
 const f=fixture(),r=await f.request({action:'search',query:'Campus'});assert.equal(r.status,200);assert.deepEqual(await r.json(),[{latitude:31,longitude:74,label:'Public library'}]);
 const u=new URL(f.upstream[0].url);assert.equal(u.origin,'https://api.heigit.org');assert.equal(u.pathname,'/pelias/v1/autocomplete');assert.equal(u.searchParams.get('boundary.country'),'PAK');assert.equal(u.searchParams.get('size'),'5');assert.equal(u.searchParams.has('api_key'),false);assert.equal(f.upstream[0].init.headers.Authorization,'synthetic_server_key');assert.equal(f.upstream[0].init.redirect,'error');
});
test('reverse lookup preserves the exact tapped point instead of moving it to a geocoder centroid',async()=>{
 const f=fixture(),r=await f.request({action:'reverse',point:pin});assert.deepEqual(await r.json(),[{...pin,label:'Public library'}]);assert.equal(new URL(f.upstream[0].url).searchParams.get('point.lat'),'31.5');
});
test('fastest and shortest are actual provider preferences and expose only a bounded route DTO',async()=>{
 for(const mode of ['fastest','shortest']){const f=fixture({response:{features:[{geometry:{type:'LineString',coordinates:[[74.3,31.5],[74.35,31.52],[74.4,31.6]]},properties:{summary:{distance:12000,duration:900},private:'hidden'}}]}});const r=await f.request({action:'route',points:[pin,other],mode});assert.equal(r.status,200);assert.equal((await r.json()).distanceKm,12);assert.deepEqual(JSON.parse(f.upstream[0].init.body),{coordinates:[[74.3,31.5],[74.4,31.6]],preference:mode,instructions:false,geometry_simplify:true});}
});
test('malformed, injected and degenerate map requests cannot reach a provider',async()=>{
 const f=fixture();for(const body of [null,[],{action:'unknown'},{action:'status',url:'https://evil.invalid'},{action:'search',query:'ab'},{action:'reverse',point:{...pin,secret:true}},{action:'route',points:[pin,pin],mode:'shortest'},{action:'route',points:[pin,other],mode:'flying'},{action:'route',points:[pin,{latitude:91,longitude:74}],mode:'fastest'}])assert.equal((await f.request(body)).status,400);assert.equal(f.upstream.length,0);
});
test('provider failures and malformed/oversized routes expose no raw upstream messages',async()=>{
 const f=fixture({fail:true}),r=await f.request({action:'search',query:'Campus'});assert.equal(r.status,503);assert.doesNotMatch(await r.text(),/SECRET|synthetic|api.openroute/);
 for(const x of [{},{features:[{geometry:{type:'LineString',coordinates:[[74,31]]},properties:{summary:{distance:10,duration:20}}}]}])assert.throws(()=>parseRoute(x,'fastest'));
 assert.throws(()=>parsePlaces({features:Array(11).fill({})}));assert.deepEqual(parsePlaces({features:[{geometry:{type:'Point',coordinates:[999,31]},properties:{label:'Invalid'}}]}),[]);
});
