const assert=require('node:assert/strict');
const {test}=require('node:test');
const {readFileSync}=require('node:fs');
const ts=require('typescript');
const source=readFileSync('src/features/staff/workspaceRepository.ts','utf8');
const compiled=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText;
const id=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0'),who=id(1);
const profile=()=>({id:who,name:'Synthetic Driver',studentNo:'S-1',status:'verified',driving:'verified',campusId:id(21),universityId:id(11),validUntil:'2099-01-01',vehicles:[],ratingCount:0,ratingAverage:null,histogram:[1,2,3,4,5].map(score=>({score,count:0})),reviews:[],completedRides:0,cancelledRides:0,completedBookings:0,canControl:false,canRestore:false});
function repo(fetch){const exports={};new Function('require','exports','fetch','process',compiled)(name=>{
 if(name.endsWith('/config'))return require('../../src/lib/supabase/config.ts');if(name.endsWith('/feedbackRepository'))return {reportCategories:{other:'Other'}};throw Error('Unexpected dependency');
},exports,fetch,{env:{EXPO_PUBLIC_SUPABASE_URL:'https://synthetic.supabase.co',EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY:'sb_publishable_synthetic_only'}});return exports;}
const client={auth:{getSession:async()=>({error:null,data:{session:{user:{id:who},access_token:'synthetic-session'}}})}};
const signal=()=>new AbortController().signal;
const response=result=>new Response(JSON.stringify({result,expiresAt:new Date(Date.now()+50000).toISOString()}),{headers:{date:new Date().toUTCString(),'Content-Type':'application/json'}});
test('operational profile parsing hides unrecognized fields and requires the selected member identity',async()=>{
 const api=repo(async()=>response({...profile(),cnic:'PRIVATE',privateEmail:'PRIVATE'}));const p=await api.workspace(client,who,'member',{userId:who},signal());assert.equal(JSON.stringify(p).includes('PRIVATE'),false);
 await assert.rejects(api.workspace(client,who,'member',{userId:id(2)},signal()));
 const invalid=repo(async()=>response({...profile(),ratingAverage:6}));await assert.rejects(invalid.workspace(client,who,'member',{userId:who},signal()));
});
test('control requests and returned receipts are bound to the signed session and exact operation',async()=>{
 const args={userId:id(2),operationId:id(90),action:'suspend',reason:'Synthetic campus restriction reason.'},calls=[];
 const api=repo(async(url,options)=>{calls.push({url,body:JSON.parse(options.body)});return response({id:args.userId,operationId:args.operationId,action:args.action});});await api.workspace(client,who,'control',args,signal());assert.deepEqual(calls[0].body,{operation:'control',...args});assert.equal(calls.length,1);
 const wrong=repo(async()=>response({id:id(3),operationId:args.operationId,action:args.action}));await assert.rejects(wrong.workspace(client,who,'control',args,signal()),e=>e.uncertain===true);
});
test('failed writes are uncertain without automatic replay and expired display leases fail closed',async()=>{
 let calls=0;const api=repo(async()=>{calls++;return new Response('{}',{status:503});});await assert.rejects(api.workspace(client,who,'control',{userId:id(2),operationId:id(90),action:'suspend',reason:'Synthetic reason.'},signal()),e=>e.uncertain===true);assert.equal(calls,1);
 const expired=repo(async()=>new Response(JSON.stringify({result:profile(),expiresAt:new Date(Date.now()-1000).toISOString()})));await assert.rejects(expired.workspace(client,who,'member',{userId:who},signal()));
});
test('own profile RPC accepts no target and rejects staff controls or another student in the response',async()=>{
 let args;const own={...client,rpc:(...values)=>{args=values;return {setHeader(){return this;},abortSignal:async()=>({error:null,data:profile()})};}};
 const api=repo(()=>{throw Error('No Edge request expected');});assert.equal((await api.ownTripProfile(own,who,signal())).id,who);assert.deepEqual(args,['get_my_trip_profile']);
 for(const changed of [{id:id(2)},{canControl:true}]){own.rpc=()=>({setHeader(){return this;},abortSignal:async()=>({error:null,data:{...profile(),...changed}})});await assert.rejects(api.ownTripProfile(own,who,signal()));}
});
