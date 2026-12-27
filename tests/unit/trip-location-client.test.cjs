const assert=require('node:assert/strict'),{test}=require('node:test'),fs=require('node:fs'),ts=require('typescript');
const compile=p=>ts.transpileModule(fs.readFileSync(p,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText;
const config={},ride={},api={};new Function('exports',compile('src/features/rides/mapConfig.ts'))(config);new Function('exports',compile('src/features/rides/rideRepository.ts'))(ride);
new Function('exports','require',compile('src/features/rides/tripLocationRepository.ts'))(api,p=>p.includes('mapConfig')?config:ride);
const who='00000000-0000-4000-8000-000000000001',rideId='00000000-0000-4000-8000-000000000041',session='00000000-0000-4000-8000-000000000070';
function payload(){const now=new Date();return{rideId,serverTime:now.toISOString(),role:'passenger',participants:[{key:'driver',name:'Synthetic Driver',role:'driver',mine:false,point:{latitude:31.5,longitude:74.3},updatedAt:now.toISOString(),expiresAt:new Date(+now+60000).toISOString()},{key:'passenger:'+who,name:'Synthetic Passenger',role:'passenger',mine:true,point:null,updatedAt:null,expiresAt:null}]};}
function client(response=payload(),user=who){const calls=[];return{calls,auth:{getSession:async()=>({data:{session:{user:{id:user}}}})},rpc:(name,args)=>({abortSignal:async()=>{calls.push({name,args});return{data:response,error:null};}})};}
test('location DTO rejects another passenger, duplicate identities, invalid points and excessive expiry',()=>{
 assert.equal(api.parseTripLocations(payload(),rideId).participants.length,2);
 for(const change of [p=>p.participants.push({...p.participants[1],key:'passenger:'+session,mine:false}),p=>p.participants[0].point.latitude=NaN,p=>p.participants[0].expiresAt='2099-01-01T00:00:00Z',p=>p.participants[1].mine=false,p=>p.participants[1].key='driver']){const p=payload();change(p);assert.throws(()=>api.parseTripLocations(p,rideId));}
});
test('fresh precise GPS only; no synthetic accuracy or stale sample fallback',()=>{
 const now=Date.now(),p={latitude:31,longitude:74,accuracy:10,sampledAt:now};assert.equal(api.validLocationSample(p,now),true);
 for(const extra of [{accuracy:201},{accuracy:NaN},{sampledAt:now-31000},{sampledAt:now+6000},{longitude:Infinity}])assert.equal(api.validLocationSample({...p,...extra},now),false);
});
test('account changes and aborted work cannot read or publish any GPS',async()=>{
 const c=client(payload(),session),signal=new AbortController().signal;await assert.rejects(api.readTripLocations(c,who,rideId,signal));assert.equal(c.calls.length,0);
 const c2=client(true),controller=new AbortController();controller.abort();await assert.rejects(api.beginTripLocation(c2,who,rideId,session,controller.signal));assert.equal(c2.calls.length,0);
});
test('GPS write is account-derived, session-bound and sends only a fresh point whitelist',async()=>{
 const c=client(true),point={latitude:31,longitude:74,accuracy:10,sampledAt:Date.now(),privateAddress:'DO NOT SEND'};
 await api.updateTripLocation(c,who,rideId,session,point,new AbortController().signal);assert.equal(c.calls.length,1);assert.equal(c.calls[0].name,'update_trip_location');
 assert.deepEqual(Object.keys(c.calls[0].args).sort(),['p_ride_id','p_session_id','p_latitude','p_longitude','p_accuracy','p_sampled_at'].sort());assert.ok(!JSON.stringify(c.calls).includes('DO NOT SEND'));
});
