const assert=require('node:assert/strict'),{test,after}=require('node:test'),{readFileSync}=require('node:fs'),{resolve}=require('node:path'),ts=require('typescript');
const api={};const code=ts.transpileModule(readFileSync(resolve(__dirname,'../../src/features/staff/workspaceRepository.ts'),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText;
new Function('exports','require',code)(api,name=>name==='@/lib/supabase/config'?{readPublicSupabaseConfig:()=>({url:'https://example.test',publishableKey:'synthetic-public'})}:{reportCategories:{unsafe_driving:'Unsafe driving',other:'Other'}});
const id=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0'),who=id(7),original=global.fetch;after(()=>{global.fetch=original;});
const signal=()=>new AbortController().signal;
function fixture(result={reportId:id(81),status:'resolved'}){
  const f={calls:[],owner:who,status:200,skew:0,lease:60000,result};
  f.client={auth:{getSession:async()=>({data:{session:{user:{id:f.owner},access_token:'synthetic_bound_staff_session'}}})}};
  global.fetch=async(url,options)=>{f.calls.push({url,options});return new Response(JSON.stringify({result:f.result,expiresAt:new Date(Date.now()+f.skew+f.lease).toISOString()}),{status:f.status,headers:{'content-type':'application/json',date:new Date(Date.now()+f.skew).toUTCString()}});};return f;
}
test('workspace transport binds a checked bearer without actor/MFA fields and tolerates clock skew within one minute',async t=>{
  const fixedNow=Date.now();t.mock.method(Date,'now',()=>fixedNow);
  const f=fixture();f.skew=300000;f.result.privateCredential='PRIVATE';const start=Date.now();
  const r=await api.workspace(f.client,who,'reviewReport',{reportId:id(81),operationId:id(700),decision:'warn',reason:'Synthetic decision reason.'},signal());
  assert.deepEqual(r.data,{reportId:id(81),status:'resolved'});assert.ok(r.expiresAt>start&&r.expiresAt<=start+60000);
  assert.equal(f.calls[0].options.headers.Authorization,'Bearer synthetic_bound_staff_session');const body=JSON.parse(f.calls[0].options.body);assert.equal(body.operation,'reviewReport');assert.equal(Object.hasOwn(body,'actorId'),false);assert.equal(Object.hasOwn(body,'mfaVerified'),false);
});
test('workspace account changes and aborted work issue no private request',async()=>{
  const f=fixture();f.owner=id(8);await assert.rejects(api.workspace(f.client,who,'system',{},signal()),e=>e.access);assert.equal(f.calls.length,0);
  f.owner=who;const c=new AbortController();c.abort();await assert.rejects(api.workspace(f.client,who,'system',{},c.signal));assert.equal(f.calls.length,0);
});
test('mismatched decision references and overlong display leases remain uncertain without exposing provider text',async()=>{
  const f=fixture({reportId:id(82),status:'resolved'}),args={reportId:id(81),operationId:id(700),decision:'warn',reason:'Synthetic decision reason.'};
  await assert.rejects(api.workspace(f.client,who,'reviewReport',args,signal()),e=>e.uncertain&&!e.message.includes('PRIVATE'));
  f.result.reportId=id(81);f.lease=70000;await assert.rejects(api.workspace(f.client,who,'reviewReport',args,signal()),e=>e.uncertain);
  f.status=403;await assert.rejects(api.workspace(f.client,who,'reviewReport',args,signal()),e=>e.access&&!e.uncertain);
});
test('resolution is operation/kind-bound and aggregate DTOs whitelist every field',async()=>{
  const f=fixture({found:true,operationId:id(701),kind:'report',id:id(81),status:'resolved',active:null});
  await assert.rejects(api.workspace(f.client,who,'resolve',{operationId:id(700),kind:'report'},signal()));
  f.result={activeRides:1,completedRides:2,cancelledRides:0,studentQueue:1,driverQueue:0,privateUserId:'PRIVATE',demand:[{area:'Unmapped public stops',period:'Morning',requests:5,phone:'PRIVATE'}]};
  const result=await api.workspace(f.client,who,'dashboard',{campusId:id(21)},signal());assert.equal(JSON.stringify(result).includes('PRIVATE'),false);
});
