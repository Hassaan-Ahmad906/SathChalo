import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createPushWorker } from '../functions/_shared/push-worker.mjs';
import { id } from './booking-fixture.mjs';
const key='ab'.repeat(32), token='synthetic_fcm_worker_token_0000000000000001', hash='cd'.repeat(32);
const job={notificationId:id(100),revision:'1',devices:[id(601),id(602)]};
function fixture(overrides={}){
  const calls=[],sends=[];
  const results={verify_push_worker_key:true,claim_push_work:{lease:id(800),jobs:[job]},
    prepare_push_delivery:{token,tokenHash:hash,urgent:false,ttl:60},record_push_delivery:true,finish_push_work:true,...overrides};
  const admin={rpc:async(name,args)=>{calls.push({name,args});const value=results[name];
    return typeof value==='function'?value(args):{data:value,error:null};}};
  const sender={authorize:async()=>{sends.push('authorize');},send:async(value,options)=>{sends.push({value,options});return 'sent';}};
  const invoke=createPushWorker({admin,sender});
  const request=(headers={},body='{}',method='POST')=>invoke(new Request('https://example.test/push-worker',{
    method,headers:{'content-type':'application/json','x-push-worker-key':key,...headers},...(method==='GET'?{}:{body})}));
  return {calls,sends,request,results,sender};
}
test('worker denies browsers, other methods, malformed/invalid proofs and bodies before touching devices',async()=>{
  for(const [headers,body,method,status] of [[{origin:'https://example.test'},'{}','POST',403],[{},'{}','GET',403],
    [{'x-push-worker-key':'bad'},'{}','POST',403],[{},'{"token":"forbidden"}','POST',400],[{},'x'.repeat(1025),'POST',413]]){
    const f=fixture(),r=await f.request(headers,body,method);assert.equal(r.status,status);assert.equal(f.calls.length,0);assert.equal(f.sends.length,0);
  }
  const f=fixture({verify_push_worker_key:false});assert.equal((await f.request()).status,403);assert.equal(f.calls.length,1);assert.equal(f.sends.length,0);
});
test('worker binds each private send and acknowledgement to its revision, device and lease; HTTP exposes counts only',async()=>{
  const f=fixture(),r=await f.request();assert.equal(r.status,200);assert.equal(r.headers.get('cache-control'),'no-store');
  assert.deepEqual(await r.json(),{checked:1,sent:2,retried:0});assert.equal(f.sends.length,3);
  for(const device of job.devices){
    const prepared=f.calls.find(c=>c.name==='prepare_push_delivery'&&c.args.p_device===device);
    assert.deepEqual(prepared.args,{p_key:key,p_lease:id(800),p_notification:job.notificationId,p_revision:'1',p_device:device});
    assert.deepEqual(f.calls.find(c=>c.name==='record_push_delivery'&&c.args.p_device===device).args,
      {...prepared.args,p_token_hash:hash,p_outcome:'sent'});
  }
  assert.deepEqual(f.calls.at(-1),{name:'finish_push_work',args:{p_key:key,p_lease:id(800),p_success:true}});
});
test('disabled warmup authenticates the sender without sending and a busy lease never authenticates',async()=>{
  const f=fixture({claim_push_work:{lease:id(800),jobs:[]}});assert.equal((await f.request()).status,200);assert.deepEqual(f.sends,['authorize']);
  const busy=fixture({claim_push_work:{lease:null,jobs:[]}});assert.equal((await busy.request()).status,202);assert.deepEqual(busy.sends,[]);
});
test('revoked devices skip sending; retry and unregistered outcomes remain server-private',async()=>{
  for(const outcome of ['retry','unregistered',null]){
    const f=fixture(outcome===null?{prepare_push_delivery:null}:{});f.sender.send=async()=>outcome;
    const r=await f.request();assert.equal(r.status,200);const body=await r.json();assert.equal(body.sent,0);assert.equal(body.retried,outcome==='retry'?2:0);
    assert.equal(f.calls.filter(c=>c.name==='record_push_delivery'&&c.args.p_outcome===(outcome??'skip')).length,2);
  }
});
test('provider/configuration and contract failures return a fixed error and release only the owned lease',async()=>{
  for(const mode of ['provider','contract','rpc']){
    const f=fixture();
    if(mode==='provider')f.sender.authorize=async()=>{throw new Error(token+key);};
    if(mode==='contract')f.results.prepare_push_delivery={token,tokenHash:hash,urgent:true,ttl:60};
    if(mode==='rpc')f.results.prepare_push_delivery=()=>({data:null,error:{message:token+key}});
    const r=await f.request();assert.equal(r.status,503);assert.deepEqual(await r.json(),{error:'Push delivery unavailable.'});
    assert.equal(f.calls.at(-1).name,'finish_push_work');assert.equal(f.calls.at(-1).args.p_success,false);
  }
});
test('malformed jobs and stale acknowledgements cannot claim successful sends',async()=>{
  const bad=fixture({claim_push_work:{lease:id(800),jobs:[{...job,devices:[id(601),id(601)]}]}});
  assert.equal((await bad.request()).status,503);assert.deepEqual(bad.sends,['authorize']);
  const f=fixture({record_push_delivery:false});assert.deepEqual(await (await f.request()).json(),{checked:1,sent:0,retried:0});
});
