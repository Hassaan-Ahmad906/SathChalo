const assert=require('node:assert/strict');
const {test}=require('node:test');
const {readFileSync}=require('node:fs');
const {resolve}=require('node:path');
const ts=require('typescript');
const api={};new Function('exports',ts.transpileModule(readFileSync(resolve(__dirname,'../../src/features/notifications/pushSession.ts'),'utf8'),
  {compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText)(api);
const a='00000000-0000-4000-8000-000000000001',b='00000000-0000-4000-8000-000000000002',proof='00000000-0000-4000-8000-000000000601';
function fixture(){
  const f={preference:null,calls:[],permissions:[],tokens:0,clears:0,state:null,available:true,granted:true,failedCleanup:false};
  const native={initialize:async()=>true,read:async()=>f.preference,write:async p=>{f.preference={...p};},newId:()=>proof,
    permission:async ask=>{f.permissions.push(ask);return {granted:f.granted,canAskAgain:false};},
    token:async()=>{f.tokens++;return 'synthetic_fcm_native_token_0000000000000001';},clear:async()=>{f.clears++;}};
  const request=async(who,name,installation,signal,token)=>{
    f.calls.push({who,name,installation,signal,token});
    if(name==='get_push_setup')return {available:f.available,registered:false};
    if(name==='unregister_push_device'&&f.failedCleanup)throw Error('PRIVATE');
    return name==='register_push_device';
  };
  f.native=native;f.request=request;f.session=api.createPushSession(native,(...args)=>f.request(...args),s=>{f.state={...s};});return f;
}
test('startup and ineligible enable do not prompt or obtain a token',async()=>{
  const f=fixture();await f.session.setAccount(a);assert.equal(f.state.available,true);assert.equal(f.state.enabled,false);
  assert.equal(f.tokens,0);assert.deepEqual(f.permissions,[]);assert.equal(f.preference,null);
  f.available=false;await f.session.enable();assert.equal(f.tokens,0);assert.deepEqual(f.permissions,[]);
});
test('explicit opt-in stores a secure installation choice without a token; foreground refresh never prompts',async()=>{
  const f=fixture();await f.session.setAccount(a);await f.session.enable();
  assert.deepEqual(f.preference,{installation:proof,owner:a,enabled:true,cleanup:false});assert.equal(f.state.enabled,true);
  await f.session.refresh();assert.deepEqual(f.permissions,[true,false]);assert.equal(f.tokens,2);
  assert.equal(f.calls.filter(c=>c.name==='register_push_device').length,2);
  assert.equal(JSON.stringify(f.preference).includes('synthetic_fcm'),false);
});
test('another account does not inherit opt-in and invalidates the old local token',async()=>{
  const f=fixture();await f.session.setAccount(a);await f.session.enable();await f.session.setAccount(b);
  assert.equal(f.state.enabled,false);assert.equal(f.preference.owner,b);assert.equal(f.preference.enabled,false);assert.equal(f.clears,1);
  assert.equal(f.calls.filter(c=>c.name==='register_push_device'&&c.who===b).length,0);
  await f.session.enable();assert.equal(f.preference.enabled,true);assert.equal(f.preference.installation,proof);
});
test('account change while token retrieval is pending cannot register for the old or new account',async()=>{
  const f=fixture();let resolveToken,started;const ready=new Promise(r=>{started=r;});
  f.native.token=()=>new Promise(r=>{resolveToken=r;started();});
  await f.session.setAccount(a);const enabling=f.session.enable();await ready;
  const switching=f.session.setAccount(b);resolveToken('synthetic_fcm_native_token_0000000000000001');await enabling;await switching;
  assert.equal(f.calls.filter(c=>c.name==='register_push_device').length,0);assert.equal(f.preference.enabled,false);assert.equal(f.clears,1);
});
test('uncertain registration retains its proof and opt-out revokes it before discarding consent',async()=>{
  const f=fixture();const original=f.request;f.request=async(...args)=>{
    if(args[1]==='register_push_device')throw Error('PRIVATE PROVIDER CREDENTIAL');return original(...args);
  };
  await f.session.setAccount(a);await f.session.enable();assert.equal(f.preference.installation,proof);assert.equal(f.preference.cleanup,true);
  assert.equal(f.state.notice.includes('PRIVATE'),false);await f.session.disable();
  assert.equal(f.calls.at(-1).name,'unregister_push_device');assert.equal(f.preference.cleanup,false);assert.equal(f.clears,1);
});
test('opt-out during an in-flight registration aborts it and revokes its retained proof',async()=>{
  const f=fixture();let release,started,signal;const ready=new Promise(r=>{started=r;}),original=f.request;
  f.request=(...args)=>args[1]==='register_push_device'?new Promise(r=>{signal=args[3];release=r;started();}):original(...args);
  await f.session.setAccount(a);const enabling=f.session.enable();await ready;
  const disabling=f.session.disable();assert.equal(signal.aborted,true);release(true);await enabling;await disabling;
  assert.equal(f.preference.enabled,false);assert.equal(f.preference.cleanup,false);assert.equal(f.calls.at(-1).name,'unregister_push_device');
});
test('failed logout cleanup remains explicit and is retried on reconnect without re-enabling alerts',async()=>{
  const f=fixture();await f.session.setAccount(a);await f.session.enable();f.failedCleanup=true;await f.session.disable();
  assert.equal(f.preference.enabled,false);assert.equal(f.preference.cleanup,true);assert.equal(f.state.cleanup,true);assert.equal(f.clears,1);
  f.failedCleanup=false;await f.session.refresh();assert.equal(f.preference.cleanup,false);assert.equal(f.state.enabled,false);assert.equal(f.tokens,1);
});
test('revoked OS permission unregisters an opted-in device without asking again',async()=>{
  const f=fixture();await f.session.setAccount(a);await f.session.enable();f.granted=false;await f.session.refresh();
  assert.equal(f.state.enabled,false);assert.equal(f.state.settings,true);assert.equal(f.preference.enabled,false);assert.equal(f.clears,1);
  assert.deepEqual(f.permissions,[true,false]);assert.equal(f.calls.at(-1).name,'unregister_push_device');
});
test('token rotation uses the supplied token and never recursively fetches another one',async()=>{
  const f=fixture();await f.session.setAccount(a);await f.session.enable();await f.session.tokenChanged('synthetic_fcm_rotated_token_00000000000001');
  assert.equal(f.tokens,1);assert.equal(f.calls.at(-1).token,'synthetic_fcm_rotated_token_00000000000001');
  await f.session.disable();await f.session.tokenChanged('synthetic_fcm_late_token_00000000000000001');assert.equal(f.state.enabled,false);
  assert.equal(f.calls.filter(c=>c.name==='register_push_device').length,2);
});
