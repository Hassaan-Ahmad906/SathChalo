const assert=require('node:assert/strict'),{test}=require('node:test'),fs=require('node:fs'),ts=require('typescript');
function fixture(granted=true){
 const handlers=new Set();let removes=0,requests=0,callback;
 const state={currentState:'active',addEventListener:(_,cb)=>{handlers.add(cb);return{remove:()=>handlers.delete(cb)}}};
 const sdk={Accuracy:{Balanced:3},requestForegroundPermissionsAsync:async()=>{requests++;return{granted}},hasServicesEnabledAsync:async()=>true,watchPositionAsync:async(options,cb)=>{assert.equal(options.timeInterval,15000);assert.equal(options.distanceInterval,0);callback=cb;return{remove:()=>removes++}}};
 const api={};new Function('exports','require',ts.transpileModule(fs.readFileSync('src/features/rides/deviceLocation.native.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText)(api,p=>p==='react-native'?{AppState:state}:sdk);
 return{api,sdk,state,handlers,get removes(){return removes},get requests(){return requests},sample:p=>callback(p)};
}
test('native location requests only foreground permission, waits for active state and returns a removable watcher',async()=>{
 const f=fixture();await f.api.prepareDeviceLocation();let got;const stop=await f.api.watchDeviceLocation(p=>got=p,()=>{});f.sample({coords:{latitude:31,longitude:74,accuracy:8},timestamp:Date.now()});assert.equal(got.accuracy,8);assert.equal(f.requests,1);stop();assert.equal(f.removes,1);
});
test('permission denial and disabled device services start no native location watcher',async()=>{
 const denied=fixture(false);await assert.rejects(denied.api.prepareDeviceLocation());assert.equal(denied.removes,0);
 const disabled=fixture();disabled.sdk.hasServicesEnabledAsync=async()=>false;await assert.rejects(disabled.api.prepareDeviceLocation());
});
test('native permission return waits for foreground instead of tracking while backgrounded',async()=>{
 const f=fixture();f.state.currentState='background';const preparing=f.api.prepareDeviceLocation();await new Promise(r=>setImmediate(r));assert.equal(f.handlers.size,1);f.state.currentState='active';for(const h of f.handlers)h('active');await preparing;assert.equal(f.handlers.size,0);
});
test('missing accuracy is rejected upstream rather than invented as an accurate position',async()=>{
 const f=fixture();let sample;const stop=await f.api.watchDeviceLocation(p=>sample=p,()=>{});f.sample({coords:{latitude:31,longitude:74,accuracy:null},timestamp:Date.now()});assert.equal(sample.accuracy,Infinity);stop();
});
