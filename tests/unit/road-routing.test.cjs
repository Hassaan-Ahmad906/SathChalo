const assert=require('node:assert/strict'),{test}=require('node:test'),fs=require('node:fs'),ts=require('typescript');
const config={},api={};const compile=p=>ts.transpileModule(fs.readFileSync(p,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText;
new Function('exports',compile('src/features/rides/mapConfig.ts'))(config);
new Function('exports','require',compile('src/features/rides/roadRouting.ts'))(api,()=>config);
const points=[{latitude:31.5,longitude:74.3},{latitude:31.6,longitude:74.4}],body={route:{summary:{totalLength:1.565,totalTime:328.454},legs:[{geometry:[[74.3,31.5],[74.4,31.6]]}]}};
test('road parser uses kilometres/seconds, validates geometry and returns a small whitelist',()=>{
 assert.deepEqual(api.parseRoadRoute(body,'shortest'),{points,distanceKm:1.565,durationSeconds:328.454,mode:'shortest'});assert.equal(api.routeSummary(api.parseRoadRoute(body,'shortest')),'1.6 km · about 5 min');
 for(const value of [null,{}, {...body,route:{...body.route,summary:{totalLength:NaN,totalTime:1}}},{route:{...body.route,legs:[{geometry:[[200,31],[74,31]]}]}}])assert.throws(()=>api.parseRoadRoute(value,'fastest'));
});
test('direct routing posts explicit shortest/fastest modes with bounded whitelisted coordinates',async()=>{
 const old=global.fetch;let sent;global.fetch=async(url,options)=>{sent={url,options};return new Response(JSON.stringify(body));};try{
  await api.requestRoadRoute(points,'shortest','synthetic_test_key',new AbortController().signal,true);
  assert.equal(new URL(sent.url).origin,'https://api.maptiler.com');assert.equal(sent.options.redirect,'error');assert.equal(sent.options.headers['User-Agent'],config.MAP_USER_AGENT);
  assert.deepEqual(JSON.parse(sent.options.body).profileOptions,{mode:'shortest'});assert.equal(JSON.parse(sent.options.body).response.encodePoints,false);
  await api.requestRoadRoute(points,'fastest','synthetic_test_key',new AbortController().signal,false);assert.equal(sent.options.headers['User-Agent'],undefined);
 }finally{global.fetch=old;}
});
test('routing provider/quota failures reveal no key, URL or provider payload',async()=>{
 const old=global.fetch;global.fetch=async()=>new Response('PRIVATE_PROVIDER_DETAIL',{status:429});try{await assert.rejects(api.requestRoadRoute(points,'fastest','synthetic_test_key',new AbortController().signal,true),e=>!e.message.includes('PRIVATE')&&!e.message.includes('synthetic_test_key'));}finally{global.fetch=old;}
});
test('a pickup sharing the start pin creates no zero-length leg or duplicate route charge',async()=>{
 const old=global.fetch;let calls=0;global.fetch=async(_,options)=>{calls++;assert.equal(JSON.parse(options.body).locations.length,2);return new Response(JSON.stringify(body));};
 try{await api.requestRoadRoute([points[0],points[0],points[1]],'shortest','synthetic_test_key',new AbortController().signal,true);assert.equal(calls,1);await assert.rejects(api.requestRoadRoute([points[0],points[0]],'shortest','synthetic_test_key',new AbortController().signal,true));assert.equal(calls,1);}finally{global.fetch=old;}
});
