import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { test } from 'node:test';
import { sealPrivateIdentity } from '../functions/_shared/private-identity.mjs';
import { createStaffViewerHandler } from '../functions/_shared/staff-viewer-handler.mjs';
const id=(n)=>`00000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
const reviewer=id(3),student=id(1),requestId=id(31);
const start=Date.parse('2026-12-04T00:00:00Z'),issuer='https://example.test/auth/v1';
const secrets={encryptionKeyBase64:Buffer.alloc(32,1).toString('base64'),digestKeyBase64:Buffer.alloc(32,2).toString('base64'),keyVersion:1};
const privateInput={cnic:'0000012345678',phone:'03000000000',address:{line1:'Synthetic House',area:'Demo Area',city:'Lahore'},consentAccepted:true,addressConfirmed:true,detailsAccurate:true,studentCardHasBack:true};
async function fixture({claims={},authError=false,denied=false,rpcError=false,corrupt=false,badPath=false,missing=false,sizeMismatch=false,slow=false}={}){
  const calls=[],downloads=[];let clock=start;
  const sealed=await sealPrivateIdentity({userId:student,input:privateInput,...secrets});
  const row={requestId,fullName:'Student Demo',studentNo:'ROLL-1',campusName:'Demo Campus',universityName:'Demo University',submittedAt:'2026-12-04T00:00:00Z'};
  const pixels=new Uint8Array([255,216,255,217]);
  const admin={auth:{getUser:async(token)=>{calls.push(['getUser',token]);return{error:authError?{}:null,data:{user:{id:reviewer,email:'reviewer@example.test',email_confirmed_at:'2026-12-01T00:00:00Z',factors:[{factor_type:'totp',status:'verified'}]}}};},
    getClaims:async(token)=>{calls.push(['getClaims',token]);return{error:null,data:{claims:{sub:reviewer,iss:issuer,aud:'authenticated',role:'authenticated',aal:'aal2',session_id:id(51),exp:start/1000+3600,iat:start/1000-60,amr:[{method:'totp'}],...claims}}};}},
    rpc:async(name,args)=>{calls.push([name,args]);let data;
      if(denied)data={allowed:false};
      else if(name==='get_student_review_queue')data={allowed:true,items:[{...row,sealedIdentity:'PRIVATE MUST BE STRIPPED',path:'PRIVATE MUST BE STRIPPED'}]};
      else if(name==='open_student_review')data={allowed:true,...row,studentId:student,email:'student@example.test',keyVersion:1,sealedIdentity:corrupt?'00'.repeat(96):Buffer.from(sealed.sealedIdentity).toString('hex'),documentKinds:['cnic_front']};
      else if(name==='open_student_review_document')data={allowed:true,kind:'cnic_front',path:badPath?'another/request.jpg':`${requestId}/cnic_front.jpg`,mimeType:'image/jpeg',size:sizeMismatch?5:pixels.length};
      else throw new Error('Unexpected staff RPC');
      return{data,error:rpcError?{message:'PRIVATE DATABASE DETAIL'}:null};},
    storage:{from:(bucket)=>{assert.equal(bucket,'verification-evidence');return{download:async(path)=>{downloads.push(path);if(slow)clock+=60000;return{data:missing?null:new Blob([pixels],{type:'image/jpeg'}),error:missing?{}:null};}};}}};
  return{calls,downloads,handle:createStaffViewerHandler({admin,issuer,secrets,now:()=>clock,allowedOrigins:['http://localhost:8083']})};
}
const req=(input={operation:'queue'},headers={})=>new Request('https://example.test/functions/v1/staff-verification',{method:'POST',headers:{authorization:'Bearer synthetic-staff-token','content-type':'application/json',...headers},body:JSON.stringify(input)});
const rpcCalls=(f)=>f.calls.filter(([name])=>!['getUser','getClaims'].includes(name));

test('private staff proxy verifies signed TOTP assurance before invoking any data RPC',async()=>{
  for(const[options,status]of[[{authError:true},401],[{claims:{aal:'aal1'}},403],[{claims:{iss:'https://foreign.test/auth/v1'}},401],[{claims:{amr:[]}},403]]){
    const f=await fixture(options);assert.equal((await f.handle(req())).status,status);assert.equal(rpcCalls(f).length,0);assert.equal(f.downloads.length,0);
  }
});
test('queue strips extra private fields and derives reviewer authority on the server',async()=>{
  const f=await fixture();const response=await f.handle(req());assert.equal(response.status,200);
  const data=await response.json();assert.equal(data.items.length,1);assert.equal(data.expiresAt,start+30000);assert.ok(!JSON.stringify(data).includes('PRIVATE'));
  assert.deepEqual(rpcCalls(f),[['get_student_review_queue',{p_reviewer_id:reviewer,p_mfa_verified:true}]]);
  assert.equal(response.headers.get('cache-control'),'no-store, private');
});
test('authorized application decrypts only at the server and omits keys, ciphertext, owner IDs and paths',async()=>{
  const f=await fixture();const response=await f.handle(req({operation:'application',requestId}));assert.equal(response.status,200);
  const data=await response.json();assert.equal(data.identity.cnic,privateInput.cnic);assert.equal(data.identity.phone,'+923000000000');assert.equal(data.identity.address.line1,'Synthetic House');assert.equal(data.identity.studentCardHasBack,true);
  assert.match(data.decisionOperationId,/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/);
  for(const key of['sealedIdentity','keyVersion','studentId','path'])assert.ok(!(key in data));
  assert.equal(f.downloads.length,0);
  const invalid=await fixture({corrupt:true});const failure=await invalid.handle(req({operation:'application',requestId}));assert.equal(failure.status,503);assert.ok(!(await failure.text()).includes(privateInput.cnic));
});
test('documents use audited canonical metadata and a no-store binary proxy rather than public URLs',async()=>{
  const f=await fixture();const response=await f.handle(req({operation:'document',requestId,kind:'cnic_front'},{origin:'http://localhost:8083'}));
  assert.equal(response.status,200);assert.equal(response.headers.get('content-type'),'image/jpeg');assert.equal(response.headers.get('x-preview-expires-at'),String(start+30000));
  assert.equal(response.headers.get('access-control-expose-headers'),'date, x-preview-expires-at');assert.match(response.headers.get('content-disposition'),/^inline;/);
  assert.equal((await response.arrayBuffer()).byteLength,4);assert.deepEqual(f.downloads,[`${requestId}/cnic_front.jpg`]);
});
test('scope denial, invalid metadata, missing images and expired leases cannot expose bytes',async()=>{
  for(const[options,status]of[[{denied:true},403],[{rpcError:true},503],[{badPath:true},503],[{missing:true},410],[{sizeMismatch:true},503],[{slow:true},410]]){
    const f=await fixture(options);const response=await f.handle(req({operation:'document',requestId,kind:'cnic_front'}));assert.equal(response.status,status);
    assert.equal(response.headers.get('content-type'),'application/json');assert.ok(!(await response.text()).includes('PRIVATE'));
    if(options.denied||options.badPath||options.rpcError)assert.equal(f.downloads.length,0);
  }
});
test('forged identity/scope, unknown operations, arbitrary paths and invalid MIME/body limits are rejected',async()=>{
  for(const input of[{operation:'queue',reviewerId:student},{operation:'queue',mfaVerified:true},{operation:'application',requestId:[requestId]},
    {operation:'document',requestId,kind:'../../private'},{operation:'document',requestId,kind:'cnic_front',path:'private/other.jpg'},{operation:'unknown'}]){
    const f=await fixture();assert.equal((await f.handle(req(input))).status,400);assert.equal(rpcCalls(f).length,0);
  }
  const f=await fixture();assert.equal((await f.handle(req(undefined,{'content-type':'text/plain'}))).status,415);
  assert.equal((await f.handle(req(undefined,{'content-length':'4097'}))).status,413);assert.equal(rpcCalls(f).length,0);
  // Measured bytes, rather than only a caller-supplied Content-Length, enforce the cap.
  assert.equal((await f.handle(new Request('https://example.test',{method:'POST',headers:{authorization:'Bearer synthetic-staff-token','content-type':'application/json'},
    body:JSON.stringify({operation:'queue',padding:'x'.repeat(4096)})}))).status,413);
  assert.equal(rpcCalls(f).length,0);
});
test('untrusted origins and method probing never reach private data; trusted preflight is bounded',async()=>{
  const f=await fixture();assert.equal((await f.handle(req(undefined,{origin:'https://untrusted.test'}))).status,403);assert.equal(f.calls.length,0);
  assert.equal((await f.handle(new Request('https://example.test'))).status,405);
  const preflight=await f.handle(new Request('https://example.test',{method:'OPTIONS',headers:{origin:'http://localhost:8083'}}));
  assert.equal(preflight.status,204);assert.equal(preflight.headers.get('access-control-allow-origin'),'http://localhost:8083');
});
