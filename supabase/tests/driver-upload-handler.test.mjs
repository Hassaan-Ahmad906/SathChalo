import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { test } from 'node:test';
import jpeg from 'jpeg-js';
import { createDriverUploadHandler } from '../functions/_shared/driver-upload-handler.mjs';
import { openDriverDetails } from '../functions/_shared/driver-details.mjs';
import { png } from './evidence-fixture.mjs';
const id=(n)=>`00000000-0000-4000-8000-${String(n).padStart(12,'0')}`,userId=id(1),vehicleId=id(2),requestId=id(3);
const kinds=['licence_front','licence_back','vehicle_registration','vehicle_photo'];
const input={licenceNumber:'DEMO-LICENCE-ONLY',licenceClass:'Motorcar',expiresOn:'2099-06-30',plate:'DEMO-ONLY',consentAccepted:true,detailsAccurate:true,licenceBelongsToMe:true,vehicleUseAuthorized:true};
const secrets={encryptionKeyBase64:Buffer.alloc(32,19).toString('base64'),keyVersion:1};
function fixture({authError=false,userOverrides={},admissionCode,changed=false,uploadError=false,submitError=false,committed=false,abortError=false,badKey=false,reportThrows=false}={}){
 const calls=[],uploads=[],removed=[],failures=[];
 const admin={auth:{getUser:async(token)=>{calls.push(['getUser',token]);return{error:authError?{}:null,data:{user:{id:userId,email:'driver@example.test',email_confirmed_at:'2026-12-01T00:00:00Z',...userOverrides}}};}},
  rpc:async(name,args)=>{calls.push([name,args]);
   if(name==='begin_driver_verification_upload')return{data:{requestId,snapshot:{licenceClass:changed?'Changed':input.licenceClass,expiresOn:input.expiresOn}},error:admissionCode?{code:admissionCode}:null};
   if(name==='submit_driver_verification')return{data:requestId,error:submitError?{message:'PRIVATE DATABASE DETAIL'}:null};
   if(name==='abort_driver_verification_upload')return{data:!committed,error:abortError?{}:null};
   throw Error('Unexpected RPC');},
  storage:{from:(name)=>{assert.equal(name,'verification-evidence');return{upload:async(path,bytes,options)=>{uploads.push({path,bytes,options});return{error:uploadError?{}:null};},remove:async(paths)=>{removed.push(...paths);return{error:null};}};}}};
 return{calls,uploads,removed,failures,handle:createDriverUploadHandler({admin,jpeg,secrets:{...secrets,...(badKey?{encryptionKeyBase64:'invalid'}:{})},allowedOrigins:['http://localhost:8083'],reportFailure:(failure)=>{failures.push(failure);if(reportThrows)throw Error('PRIVATE REPORT ERROR');}})};
}
function request({mutate,headers={},token=true}={}){
 const form=new FormData();form.set('details',JSON.stringify(input));form.set('vehicleId',vehicleId);
 for(const kind of kinds)form.set(kind,new Blob([png()],{type:'image/png'}),'PRIVATE-ORIGINAL-NAME.png');mutate?.(form);
 return new Request('https://example.test/functions/v1/submit-driver-verification',{method:'POST',headers:{...(token?{authorization:'Bearer synthetic-driver-token'}:{}),...headers},body:form});
}
test('driver endpoint derives a confirmed server account and rejects forged account/path fields',async()=>{
 const missing=fixture();assert.equal((await missing.handle(request({token:false}))).status,401);assert.equal(missing.calls.length,0);
 for(const options of [{authError:true},{userOverrides:{is_anonymous:true}},{userOverrides:{email_confirmed_at:null}},{userOverrides:{id:null}}]){
  const f=fixture(options);assert.equal((await f.handle(request())).status,401);assert.equal(f.uploads.length,0);
 }
 for(const field of ['userId','requestId','path','driverApproved']){const f=fixture();assert.equal((await f.handle(request({mutate:form=>form.set(field,id(9))}))).status,400);assert.equal(f.calls.length,1);}
});
test('four validated images use canonical private names and only bound ciphertext reaches SQL',async()=>{
 const f=fixture(),response=await f.handle(request());assert.equal(response.status,201);assert.deepEqual(await response.json(),{requestId,status:'pending'});
 assert.deepEqual(f.uploads.map(upload=>upload.path),kinds.map(kind=>`driver/${requestId}/${kind}.png`));
 assert.ok(f.uploads.every(upload=>upload.options.upsert===false && upload.options.contentType==='image/png' && !upload.path.includes('ORIGINAL')));
 const args=f.calls.find(([name])=>name==='submit_driver_verification')[1];assert.equal(args.p_user_id,userId);assert.equal(args.p_vehicle_id,vehicleId);
 assert.match(args.p_sealed_details,/^\\x[0-9a-f]+$/);assert.ok(!JSON.stringify(args).includes(input.licenceNumber));assert.ok(!JSON.stringify(args).includes(input.plate));
 const sealedDetails=Uint8Array.from(Buffer.from(args.p_sealed_details.slice(2),'hex'));
 const data=await openDriverDetails({userId,vehicleId,requestId,sealedDetails,...secrets});assert.equal(data.licenceNumber,input.licenceNumber);assert.equal(data.plate,input.plate);assert.ok(!('registeredOwner'in data));
 assert.equal(f.removed.length,0);assert.equal(f.failures.length,0);
});
test('declarations, all evidence, unique fields and bounded private JSON are required before admission',async()=>{
 for(const mutate of [form=>form.delete('licence_back'),form=>form.set('vehicleId','invalid'),form=>form.append('vehicleId',vehicleId),form=>form.set('details','[]'),
  form=>form.set('details',JSON.stringify({...input,vehicleUseAuthorized:false})),form=>form.set('details',JSON.stringify({...input,consentAccepted:false})),
  form=>form.set('details',JSON.stringify({...input,reviewerId:id(9)})),form=>form.set('details','x'.repeat(4097)),
  form=>form.set('vehicle_photo',new Blob(['wrong'],{type:'text/plain'}),'image.png')]){
  const f=fixture();assert.equal((await f.handle(request({mutate}))).status,400);assert.equal(f.calls.length,1);assert.equal(f.uploads.length,0);
 }
});
test('budget and changed licence metadata stop uploads; corrupt bytes are safely aborted',async()=>{
 for(const[options,status]of[[{admissionCode:'P0001'},429],[{admissionCode:'22023'},409],[{changed:true},409]]){
  const f=fixture(options);assert.equal((await f.handle(request())).status,status);assert.equal(f.uploads.length,0);
 }
 const f=fixture();const response=await f.handle(request({mutate:form=>form.set('licence_front',new Blob(['not a PNG'],{type:'image/png'}),'fake.png')}));assert.equal(response.status,400);assert.equal(f.uploads.length,0);assert.ok(f.calls.some(([name])=>name==='abort_driver_verification_upload'));
});
test('partial storage failures delete only canonical attempted objects after a confirmed safe abort',async()=>{
 const f=fixture({uploadError:true});assert.equal((await f.handle(request())).status,503);
 assert.deepEqual(f.removed,[`driver/${requestId}/licence_front.png`]);assert.equal(f.calls.filter(([name])=>name==='submit_driver_verification').length,0);
 assert.deepEqual(f.failures,[{stage:'storage',status:503}]);
});
test('ambiguous commits and abort failures retain evidence and never expose private errors or diagnostics',async()=>{
 for(const options of [{submitError:true,committed:true},{submitError:true,abortError:true},{uploadError:true,abortError:true}]){
  const f=fixture(options),response=await f.handle(request());assert.equal(response.status,503);assert.equal(f.removed.length,0);
  const body=await response.text();assert.ok(!body.includes('PRIVATE'));assert.ok(!body.includes(input.licenceNumber));
 }
 const f=fixture({badKey:true,reportThrows:true});assert.equal((await f.handle(request())).status,503);assert.equal(f.uploads.length,0);assert.deepEqual(f.failures,[{stage:'encryption',status:503}]);
});
test('origin/method/MIME and measured/declared body caps prevent private work',async()=>{
 const f=fixture();assert.equal((await f.handle(request({headers:{origin:'https://foreign.test'}}))).status,403);assert.equal(f.calls.length,0);
 assert.equal((await f.handle(new Request('https://example.test'))).status,405);
 const preflight=await f.handle(new Request('https://example.test',{method:'OPTIONS',headers:{origin:'http://localhost:8083'}}));assert.equal(preflight.status,204);assert.equal(preflight.headers.get('access-control-allow-origin'),'http://localhost:8083');
 assert.equal((await f.handle(request({headers:{'content-length':'2100001'}}))).status,413);
 assert.equal((await f.handle(new Request('https://example.test',{method:'POST',headers:{authorization:'Bearer synthetic','content-type':'application/json'},body:'{}'}))).status,415);
 assert.equal((await f.handle(new Request('https://example.test',{method:'POST',headers:{authorization:'Bearer synthetic','content-type':'multipart/form-data; boundary=x'},body:new Uint8Array(2100001)}))).status,413);
 assert.equal(f.uploads.length,0);
});
