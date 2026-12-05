import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { test } from 'node:test';
import { createDriverStaffHandler } from '../functions/_shared/driver-staff-handler.mjs';
import { sealDriverDetails } from '../functions/_shared/driver-details.mjs';
const id=n=>`00000000-0000-4000-8000-${String(n).padStart(12,'0')}`,owner=id(1),vehicle=id(2),reviewer=id(3),requestId=id(4),operationId=id(5);
const issuer='https://example.test/auth/v1',start=Date.parse('2026-12-04T00:00:00Z');
const secrets={encryptionKeyBase64:Buffer.alloc(32,23).toString('base64'),keyVersion:1};
const details={licenceNumber:'DEMO-LICENCE-ONLY',licenceClass:'Motorcar',expiresOn:'2099-06-30',plate:'DEMO-ONLY',consentAccepted:true,detailsAccurate:true,licenceBelongsToMe:true,vehicleUseAuthorized:true};
const checks={licence_identity_matches:true,licence_current:true,licence_class_permits_vehicle:true,vehicle_registration_valid:true,vehicle_evidence_matches:true,capacity_checked:true};
const approve={operation:'decision',operationId,requestId,decision:'verified',checks,approvedVehicleTypes:['car'],approvedCapacity:3};
async function fixture({authError=false,claims={},unverifiedFactor=false,denied=false,rpcCode,wrongDecision=false,corrupt=false,mismatch=false,badPath=false,missing=false,badSize=false,slow=false}={}){
 const calls=[],downloads=[];let clock=start;
 const sealed=await sealDriverDetails({userId:owner,vehicleId:vehicle,requestId,input:details,...secrets});
 const row={requestId,fullName:'Synthetic Driver',studentNo:'DEMO-1',campusName:'Demo Main',universityName:'Demo University',submittedAt:'2026-12-04T00:00:00Z'};
 const admin={auth:{getUser:async()=>{calls.push(['getUser']);return{error:authError?{}:null,data:{user:{id:reviewer,email:'reviewer@example.test',email_confirmed_at:'2026-12-01T00:00:00Z',factors:[{factor_type:'totp',status:unverifiedFactor?'unverified':'verified'}]}}};},
  getClaims:async()=>{calls.push(['getClaims']);return{error:null,data:{claims:{sub:reviewer,iss:issuer,aud:'authenticated',role:'authenticated',aal:'aal2',amr:[{method:'totp',timestamp:start/1000-60}],session_id:id(6),iat:start/1000-60,exp:start/1000+3600,...claims}}};}},
  rpc:async(name,args)=>{calls.push([name,args]);let data;
   if(name==='review_driver_verification')data=wrongDecision?id(99):args.p_operation_id;
   else if(denied)data={allowed:false};
   else if(name==='get_driver_review_queue')data={allowed:true,items:[{...row,path:'PRIVATE',sealedDetails:'PRIVATE'}]};
   else if(name==='open_driver_review')data={allowed:true,...row,ownerId:owner,vehicleId:vehicle,email:'driver@example.test',keyVersion:1,sealedDetails:corrupt?'00'.repeat(96):Buffer.from(sealed.sealedDetails).toString('hex'),
    licenceClass:mismatch?'Changed':details.licenceClass,expiresOn:details.expiresOn,vehicleType:'car',model:'Demo Car',color:'White',passengerCapacity:3,documentKinds:['licence_front','licence_back','vehicle_registration','vehicle_photo']};
   else if(name==='open_driver_review_document')data={allowed:true,kind:'licence_front',path:badPath?'private/other.jpg':`driver/${requestId}/licence_front.jpg`,mimeType:'image/jpeg',size:badSize?5:4};
   else throw Error('Unexpected driver RPC');
   return{data,error:rpcCode?{code:rpcCode,message:'PRIVATE DATABASE DETAIL'}:null};},
  storage:{from:bucket=>{assert.equal(bucket,'verification-evidence');return{download:async path=>{downloads.push(path);if(slow)clock+=60000;return{data:missing?null:new Blob([new Uint8Array([255,216,255,217])],{type:'image/jpeg'}),error:missing?{message:'PRIVATE STORAGE DETAIL'}:null};}};}}};
 return{calls,downloads,handle:createDriverStaffHandler({admin,issuer,secrets,now:()=>clock,allowedOrigins:['http://localhost:8083']})};
}
const req=(input={operation:'queue'},headers={})=>new Request('https://example.test/functions/v1/driver-staff-verification',{method:'POST',headers:{authorization:'Bearer synthetic-staff-token','content-type':'application/json',...headers},body:JSON.stringify(input)});
const rpcs=f=>f.calls.filter(([name])=>!['getUser','getClaims'].includes(name));
test('driver endpoint requires online account and signed current TOTP AAL2 before any RPC',async()=>{
 for(const[options,status]of[[{authError:true},401],[{claims:{iss:'https://foreign.test/auth/v1'}},401],[{claims:{aal:'aal1'}},403],[{claims:{amr:[{method:'mfa/totp'}]}},403],[{unverifiedFactor:true},403]]){
  const f=await fixture(options);assert.equal((await f.handle(req())).status,status);assert.equal(rpcs(f).length,0);assert.equal(f.downloads.length,0);
 }
});
test('driver queue derives actor/assurance, whitelists summary data and issues bounded private leases',async()=>{
 const f=await fixture(),response=await f.handle(req());assert.equal(response.status,200);const body=await response.json();
 assert.equal(body.items.length,1);assert.equal(body.expiresAt,start+30000);assert.ok(!JSON.stringify(body).includes('PRIVATE'));
 assert.deepEqual(rpcs(f),[['get_driver_review_queue',{p_reviewer_id:reviewer,p_mfa_verified:true}]]);assert.equal(response.headers.get('cache-control'),'no-store, private');
});
test('driver application decrypts bound details only server-side and rejects altered ciphertext/snapshots',async()=>{
 const f=await fixture(),response=await f.handle(req({operation:'application',requestId}));assert.equal(response.status,200);const body=await response.json();
 assert.equal(body.details.licenceNumber,details.licenceNumber);assert.equal(body.details.plate,details.plate);assert.equal(body.vehicle.passengerCapacity,3);assert.match(body.decisionOperationId,/^[0-9a-f-]{36}$/);
 for(const key of ['ownerId','vehicleId','keyVersion','sealedDetails','path'])assert.ok(!(key in body));
 for(const options of [{corrupt:true},{mismatch:true}]){const f=await fixture(options),response=await f.handle(req({operation:'application',requestId}));assert.equal(response.status,503);assert.ok(!(await response.text()).includes(details.licenceNumber));}
});
test('driver document proxy uses only canonical private paths and exposes clock/expiry headers without public URLs',async()=>{
 const f=await fixture(),response=await f.handle(req({operation:'document',requestId,kind:'licence_front'},{origin:'http://localhost:8083'}));assert.equal(response.status,200);
 assert.equal(response.headers.get('content-type'),'image/jpeg');assert.equal(response.headers.get('access-control-expose-headers'),'date, x-preview-expires-at');assert.equal(response.headers.get('x-preview-expires-at'),String(start+30000));
 assert.equal((await response.arrayBuffer()).byteLength,4);assert.deepEqual(f.downloads,[`driver/${requestId}/licence_front.jpg`]);
});
test('scope denial, invalid paths, missing/changed bytes and expired downloads release no evidence',async()=>{
 for(const[options,status]of[[{denied:true},403],[{badPath:true},503],[{missing:true},410],[{badSize:true},503],[{slow:true},410]]){
  const f=await fixture(options),response=await f.handle(req({operation:'document',requestId,kind:'licence_front'}));assert.equal(response.status,status);assert.equal(response.headers.get('content-type'),'application/json');assert.ok(!(await response.text()).includes('PRIVATE'));
  if(options.denied||options.badPath)assert.equal(f.downloads.length,0);
 }
});
test('driver approval/rejection use canonical status and server-derived authority with exact operation confirmation',async()=>{
 const f=await fixture();assert.equal((await f.handle(req({...approve,approvedVehicleTypes:['motorcycle','car']}))).status,200);
 const args=rpcs(f)[0][1];assert.equal(args.p_reviewer_id,reviewer);assert.equal(args.p_mfa_verified,true);assert.equal(args.p_decision,'verified');assert.deepEqual(args.p_approved_vehicle_types,['car','motorcycle']);assert.equal(args.p_approved_capacity,3);
 const rejected=await fixture();const response=await rejected.handle(req({operation:'decision',operationId,requestId,decision:'rejected',checks:{},reasonCode:'expired_licence'}));assert.equal(response.status,200);
 assert.deepEqual(await response.json(),{operationId,status:'rejected'});assert.equal(rpcs(rejected)[0][1].p_approved_vehicle_types,null);assert.equal(rpcs(rejected)[0][1].p_approved_capacity,null);
 for(const[options,status]of[[{rpcCode:'42501'},403],[{rpcCode:'22023'},409],[{rpcCode:'23505'},409],[{rpcCode:'unknown'},503],[{wrongDecision:true},503]]){
  const f=await fixture(options),response=await f.handle(req(approve));assert.equal(response.status,status);assert.ok(!(await response.text()).includes('PRIVATE'));assert.equal(rpcs(f).length,1);
 }
});
test('forged authority, invalid checks/classes/capacity/reasons and arbitrary operations fail before SQL',async()=>{
 for(const input of [{operation:'queue',reviewerId:owner},{operation:'queue',mfaVerified:true},{operation:'unknown'},{operation:'document',requestId,kind:'../../private'},{operation:'application',requestId:[requestId]},
  {...approve,decision:'approved'},{...approve,checks:{...checks,licence_current:false}},{...approve,checks:{...checks,extra:true}},{...approve,approvedCapacity:0},{...approve,approvedCapacity:9},
  {...approve,approvedVehicleTypes:['car','car']},{...approve,approvedVehicleTypes:['unknown']},{operation:'decision',operationId,requestId,decision:'rejected',checks:{},reasonCode:'PRIVATE FREE TEXT'}]){
  const f=await fixture();assert.equal((await f.handle(req(input))).status,400);assert.equal(rpcs(f).length,0);
 }
});
test('driver review rejects unsafe origins/methods/MIME and declared/measured oversized JSON before private access',async()=>{
 const f=await fixture();assert.equal((await f.handle(req(undefined,{origin:'https://foreign.test'}))).status,403);assert.equal(f.calls.length,0);
 assert.equal((await f.handle(new Request('https://example.test'))).status,405);const preflight=await f.handle(new Request('https://example.test',{method:'OPTIONS',headers:{origin:'http://localhost:8083'}}));assert.equal(preflight.status,204);
 assert.equal((await f.handle(req(undefined,{'content-type':'text/plain'}))).status,415);assert.equal((await f.handle(req(undefined,{'content-length':'8193'}))).status,413);
 assert.equal((await f.handle(req({operation:'queue',padding:'x'.repeat(8192)}))).status,413);assert.equal(rpcs(f).length,0);
});
