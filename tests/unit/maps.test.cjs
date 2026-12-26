const assert=require('node:assert/strict');
const {test}=require('node:test');const ts=require('typescript');const fs=require('node:fs');
const api={};new Function('exports',ts.transpileModule(fs.readFileSync('src/features/rides/mapConfig.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText)(api);
test('reverse naming retains exact tapped coordinates and clips clean display labels',async()=>{
 const old=global.fetch;let sent;global.fetch=async(url,options)=>{sent={url,options};return new Response(JSON.stringify({features:[{geometry:{type:'Point',coordinates:[74,31]},place_name:'Public library'}]}));};
 try{const pin={latitude:31.555555,longitude:74.333333};assert.deepEqual(await api.reversePublicPlace(pin,'synthetic_test_key',new AbortController().signal),{...pin,label:'Public library'});assert.equal(new URL(sent.url).pathname,'/geocoding/74.333333,31.555555.json');assert.equal(sent.options.redirect,'error');assert.equal(sent.options.headers['User-Agent'],api.MAP_USER_AGENT);assert.equal(api.placeLabel('  Public   station  '),'Public station');assert.equal(api.placeLabel('x'.repeat(180)).length,120);}finally{global.fetch=old;}
});
const discovery={};new Function('exports','require',ts.transpileModule(fs.readFileSync('src/features/rides/mapDiscovery.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText)(discovery,()=>api);
test('map discovery intersects public endpoints and pickup proximity without inventing missing pins',()=>{
 const a={latitude:31.5,longitude:74.3},b={latitude:31.6,longitude:74.4};
 const maps=[{rideId:'mapped',routePlan:{origin:a,destination:b},points:[]},{rideId:'landmark-only',routePlan:null,points:[]},{rideId:'far',routePlan:{origin:{latitude:24.8,longitude:67},destination:{latitude:24.9,longitude:67.1}},points:[]}];
 assert.deepEqual([...discovery.matchingMapIds(maps,a,b)],['mapped']);assert.deepEqual([...discovery.matchingMapIds(maps,null,b)],['mapped']);assert.deepEqual([...discovery.matchingMapIds(maps,a,b,NaN)],[]);assert.equal(discovery.publicDistanceKm(a,a),0);assert.ok(discovery.publicDistanceKm(a,b)>10);assert.equal(discovery.publicDistanceKm(a,{latitude:NaN,longitude:0}),Infinity);
});
test('map config rejects malformed keys and public-point bounds without inventing location',()=>{
 assert.equal(api.freeMapStyle(false),'https://tiles.openfreemap.org/styles/liberty');
 assert.equal(api.freeMapStyle(true),'https://tiles.openfreemap.org/styles/dark');
 assert.equal(api.publicMapStyle(''),null);assert.equal(api.publicMapStyle('bad&key=value'),null);assert.ok(api.publicMapStyle('synthetic_test_key').startsWith('https://api.maptiler.com/'));
 for(const p of [null,{}, {latitude:NaN,longitude:0},{latitude:91,longitude:0},{latitude:0,longitude:-181},{latitude:'31',longitude:74}])assert.equal(api.validPublicPoint(p),false);
 assert.equal(api.validPublicPoint({latitude:0,longitude:0}),true);
});
test('manual public search uses direct restricted HTTPS, explicit Pakistan scope and a bounded display whitelist',async()=>{
 const previous=global.fetch;const requests=[];global.fetch=async(url,options)=>{requests.push({url:String(url),options});return new Response(JSON.stringify({features:[{geometry:{type:'Point',coordinates:[74.3,31.5]},place_name:'Synthetic public station',private:'MUST NOT APPEAR'}]}),{status:200,headers:{'Content-Type':'application/json'}});};
 try{const controller=new AbortController();const places=await api.searchPublicPlaces('Public / station','synthetic_test_key',controller.signal);assert.deepEqual(places,[{latitude:31.5,longitude:74.3,label:'Synthetic public station'}]);
 const u=new URL(requests[0].url);assert.equal(u.origin,'https://api.maptiler.com');assert.ok(u.pathname.includes('Public%20%2F%20station'));assert.equal(u.searchParams.get('country'),'pk');assert.equal(u.searchParams.get('limit'),'5');assert.equal(u.searchParams.has('proximity'),false);assert.equal(requests[0].options.headers['User-Agent'],api.MAP_USER_AGENT);assert.equal(requests[0].options.signal,controller.signal);
 await assert.rejects(api.searchPublicPlaces('x','synthetic_test_key',controller.signal));assert.equal(requests.length,1);
 }finally{global.fetch=previous;}
});
test('place quota/network/oversized/malformed replies fail safely without key or provider details',async()=>{
 const previous=global.fetch;try{for(const reply of [new Response('PRIVATE PROVIDER DETAIL',{status:403}),new Response('x',{headers:{'content-length':'900000'}}),new Response('{bad json'),new Response(JSON.stringify({features:Array(6).fill({})}))]){
 global.fetch=async()=>reply;await assert.rejects(api.searchPublicPlaces('Public station','synthetic_test_key',new AbortController().signal),e=>!e.message.includes('PRIVATE')&&!e.message.includes('synthetic_test_key'));
 }}finally{global.fetch=previous;}
});
