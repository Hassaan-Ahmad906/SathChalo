import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { test } from 'node:test';
import { normalizeDriverDetails,sealDriverDetails,openDriverDetails } from '../functions/_shared/driver-details.mjs';
const id=(n)=>`00000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
const input={licenceNumber:' DEMO-LICENCE-ONLY ',licenceClass:' Motorcar ',expiresOn:'2099-06-30',plate:' DEMO-ONLY ',registeredOwner:' Synthetic Owner ',consentAccepted:true,detailsAccurate:true,licenceBelongsToMe:true,vehicleUseAuthorized:true};
const options={userId:id(1),vehicleId:id(2),requestId:id(3),keyVersion:1,encryptionKeyBase64:Buffer.alloc(32,19).toString('base64'),input};
test('driver private fields normalize without pretending to authenticate licence or registration',()=>{
  const data=normalizeDriverDetails(input);assert.equal(data.licenceNumber,'DEMO-LICENCE-ONLY');assert.equal(data.licenceClass,'Motorcar');assert.equal(data.plate,'DEMO-ONLY');assert.equal(data.registeredOwner,'Synthetic Owner');
  assert.ok(!('studentVerified'in data));assert.ok(!('driverApproved'in data));
  for(const field of ['consentAccepted','detailsAccurate','licenceBelongsToMe','vehicleUseAuthorized'])assert.throws(()=>normalizeDriverDetails({...input,[field]:false}),/Confirm/);
});
test('malformed dates, arrays, controls and overlong private fields fail before encryption',async()=>{
  for(const change of [{expiresOn:'2099-02-30'},{expiresOn:'invalid'},{licenceNumber:'No\nLine'},{registeredOwner:'x'.repeat(121)},{plate:'x'.repeat(33)},{licenceClass:''},{plate:2}])
    await assert.rejects(sealDriverDetails({...options,input:{...input,...change}}),TypeError);
  assert.throws(()=>normalizeDriverDetails([]),TypeError);
});
test('private driver encryption roundtrips with random nonces and no plaintext licence or plate in ciphertext',async()=>{
  const first=await sealDriverDetails(options),second=await sealDriverDetails(options);
  assert.notDeepEqual(first.sealedDetails.subarray(0,12),second.sealedDetails.subarray(0,12));
  assert.ok(first.sealedDetails.length>29 && first.sealedDetails.length<=8192);
  const data=await openDriverDetails({...options,...first});assert.equal(data.licenceNumber,'DEMO-LICENCE-ONLY');assert.equal(data.plate,'DEMO-ONLY');assert.equal(data.expiresOn,input.expiresOn);
  assert.ok(Number.isFinite(Date.parse(data.consentAcceptedAt)));assert.equal(data.vehicleUseAuthorized,true);
  assert.ok(!new TextDecoder().decode(first.sealedDetails).includes('DEMO-LICENCE-ONLY'));
});
test('ciphertext cannot be copied to another account, vehicle, request, key version or key',async()=>{
  const sealed=await sealDriverDetails(options);
  for(const changed of [{userId:id(8)},{vehicleId:id(8)},{requestId:id(8)},{keyVersion:2},{encryptionKeyBase64:Buffer.alloc(32,20).toString('base64')},
    {sealedDetails:Uint8Array.from(sealed.sealedDetails,(byte,index)=>index===20?byte^1:byte)}])
    await assert.rejects(openDriverDetails({...options,...sealed,...changed}),{name:'OperationError'});
});
test('invalid binding, key configuration and malformed ciphertext fail closed',async()=>{
  for(const changed of [{userId:'bad'},{vehicleId:null},{requestId:[]},{keyVersion:0},{keyVersion:32768},{encryptionKeyBase64:'invalid'}])
    await assert.rejects(sealDriverDetails({...options,...changed}));
  for(const sealedDetails of [[],new Uint8Array(28),new Uint8Array(8193)])await assert.rejects(openDriverDetails({...options,sealedDetails}));
});
