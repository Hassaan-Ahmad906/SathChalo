import { HttpError, boundedForm } from './upload-http.mjs';
import { normalizeDriverDetails,sealDriverDetails } from './driver-details.mjs';
import { validateEvidenceImage } from './evidence-image.mjs';
const kinds=['licence_front','licence_back','vehicle_registration','vehicle_photo'];
const fields=new Set(['details','vehicleId',...kinds]);
const detailFields=new Set(['licenceNumber','licenceClass','expiresOn','plate','registeredOwner','consentAccepted','detailsAccurate','licenceBelongsToMe','vehicleUseAuthorized']);
const uuid=(value)=>typeof value==='string' && /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(value);
const hex=(bytes)=>`\\x${Array.from(bytes,(v)=>v.toString(16).padStart(2,'0')).join('')}`;
/** Normal confirmed Auth, then trusted admission, encryption and byte validation. */
export function createDriverUploadHandler({admin,jpeg,secrets,allowedOrigins=/** @type {string[]} */([]),reportFailure=(_failure)=>{}}){
 return async(request)=>{
  const origin=request.headers.get('origin');
  const cors=origin && allowedOrigins.includes(origin)?{'access-control-allow-origin':origin,vary:'Origin'}:{};
  const reply=(status,body)=>new Response(JSON.stringify(body),{status,headers:{'content-type':'application/json','cache-control':'no-store','x-content-type-options':'nosniff',...cors}});
  if(origin && !allowedOrigins.includes(origin))return reply(403,{error:'Origin is unavailable.'});
  if(request.method==='OPTIONS')return new Response(null,{status:204,headers:{...cors,'access-control-allow-methods':'POST','access-control-allow-headers':'authorization, apikey, content-type, x-client-info'}});
  if(request.method!=='POST')return reply(405,{error:'Use POST to submit driver verification.'});
  let userId,requestId;let stage='auth';const paths=[];
  try{
   const bearer=request.headers.get('authorization')?.match(/^Bearer ([^\s]+)$/i)?.[1];
   if(!bearer || bearer.length>8192)throw new HttpError(401,'Sign in again to continue.');
   const auth=await admin.auth.getUser(bearer),account=auth.data?.user;userId=account?.id;
   if(auth.error || !uuid(userId) || account.is_anonymous===true || !account.email || !account.email_confirmed_at)throw new HttpError(401,'Sign in with your confirmed account to continue.');
   stage='form';const form=await boundedForm(request,2100000);
   for(const key of form.keys())if(!fields.has(key) || form.getAll(key).length!==1)throw new HttpError(400,'The driver upload form is invalid.');
   const vehicleId=form.get('vehicleId'),raw=form.get('details');
   if(!uuid(vehicleId) || typeof raw!=='string' || raw.length>4096)throw new HttpError(400,'Check your driver and vehicle details.');
   let input;try{input=JSON.parse(raw);}catch{throw new HttpError(400,'Check your private driver details.');}
   if(!input || typeof input!=='object' || Array.isArray(input) || Object.keys(input).some((field)=>!detailFields.has(field)))throw new HttpError(400,'Check your private driver details.');
   let normalized;try{normalized=normalizeDriverDetails(input);}catch(error){if(error instanceof TypeError)throw new HttpError(400,error.message);throw error;}
   for(const kind of kinds){const file=form.get(kind);if(!file || typeof file==='string' || file.size<1 || file.size>500000 || !['image/jpeg','image/png'].includes(file.type))throw new HttpError(400,'Add both licence sides, registration evidence and a vehicle photo, at most 500 KB each.');}
   stage='admission';const admission=await admin.rpc('begin_driver_verification_upload',{p_user_id:userId,p_vehicle_id:vehicleId});
   if(admission.error)throw new HttpError(admission.error.code==='P0001'?429:409,'Driver submission is unavailable. Refresh your details or try again later.');
   if(!uuid(admission.data?.requestId))throw new Error('Driver admission unavailable');
   requestId=admission.data.requestId;
   if(normalized.licenceClass!==admission.data.snapshot?.licenceClass || normalized.expiresOn!==admission.data.snapshot?.expiresOn)throw new HttpError(409,'Driver details changed. Refresh them before submitting.');
   stage='encryption';const sealed=await sealDriverDetails({userId,vehicleId,requestId,input,...secrets});
   for(const kind of kinds){
    stage='image';const file=form.get(kind);let image;
    try{image=await validateEvidenceImage(new Uint8Array(await file.arrayBuffer()),file.type,jpeg);}catch(error){if(error instanceof TypeError)throw new HttpError(400,error.message);throw error;}
    const path=`driver/${requestId}/${kind}.${image.extension}`;paths.push(path);stage='storage';
    const upload=await admin.storage.from('verification-evidence').upload(path,image.bytes,{contentType:image.mime,upsert:false,cacheControl:'0'});
    if(upload.error)throw new Error('Driver upload unavailable');
   }
   stage='submission';const result=await admin.rpc('submit_driver_verification',{p_request_id:requestId,p_user_id:userId,p_vehicle_id:vehicleId,p_sealed_details:hex(sealed.sealedDetails),p_key_version:sealed.keyVersion});
   if(result.error || result.data!==requestId)throw new Error('Driver submission unavailable');
   return reply(201,{requestId,status:'pending'});
  }catch(error){
   if(userId && requestId)try{
    const abort=await admin.rpc('abort_driver_verification_upload',{p_request_id:requestId,p_user_id:userId});
    if(!abort.error && abort.data===true && paths.length)await admin.storage.from('verification-evidence').remove(paths);
   }catch{/* Ambiguous state retains evidence for reconciliation; no private diagnostics. */}
   const status=error instanceof HttpError?error.status:503;
   if(status>=500)try{reportFailure({stage,status});}catch{/* Diagnostics cannot change cleanup or response. */}
   return reply(status,{error:error instanceof HttpError?error.message:'Driver submission could not be confirmed. Refresh its status before trying again.'});
  }
 };
}
