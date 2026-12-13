const assert=require('node:assert/strict');
const {test}=require('node:test');
const {readFileSync}=require('node:fs');
const {resolve}=require('node:path');
const ts=require('typescript');
const api={};new Function('exports',ts.transpileModule(readFileSync(resolve(__dirname,'../../src/features/notifications/pushRepository.ts'),'utf8'),
  {compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText)(api);
const who='00000000-0000-4000-8000-000000000001',proof='00000000-0000-4000-8000-000000000601';
function fixture(){
  const f={calls:[],owner:who,result:{data:{available:true,registered:false},error:null}};
  f.client={auth:{getSession:async()=>({data:{session:{user:{id:f.owner},access_token:'synthetic_session_binding'}}})},rpc:(name,args)=>{
    const call={name,args};f.calls.push(call);return {setHeader:(name,value)=>{call.header={name,value};return {abortSignal:async()=>f.result};}};
  }};return f;
}
test('push requests bind the checked bearer and never accept a client actor ID or expose server fields',async()=>{
  const f=fixture();f.result.data.privateToken='PRIVATE';
  assert.deepEqual(await api.pushRequest(f.client,who,'get_push_setup',proof,new AbortController().signal),{available:true,registered:false});
  assert.deepEqual(f.calls[0],{name:'get_push_setup',args:{p_installation:proof},header:{name:'Authorization',value:'Bearer synthetic_session_binding'}});
});
test('push client validates account, abort, proof and token before transport',async()=>{
  for(const mode of ['account','abort','proof','token']){
    const f=fixture(),c=new AbortController();if(mode==='account')f.owner='other';if(mode==='abort')c.abort();
    await assert.rejects(api.pushRequest(f.client,who,'register_push_device',mode==='proof'?'bad':proof,c.signal,
      mode==='token'?'bad token':'synthetic_fcm_client_token_0000000000000001'));assert.equal(f.calls.length,0);
  }
});
test('registration acknowledgement must match the requested operation; private errors remain fixed',async()=>{
  const f=fixture();await assert.rejects(api.pushRequest(f.client,who,'register_push_device',proof,new AbortController().signal,'synthetic_fcm_client_token_0000000000000001'));
  f.result={data:null,error:{message:'PRIVATE CREDENTIAL'}};
  await assert.rejects(api.pushRequest(f.client,who,'unregister_push_device',proof,new AbortController().signal),e=>e.message==='Alerts could not be updated. Your inbox still works.');
});
