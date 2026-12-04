import { ReviewError,readReviewJson,reviewerContext } from './staff-review-handler.mjs';
import { openDriverDetails } from './driver-details.mjs';
import { reviewRevision } from './review-revision.mjs';
const uuid=(v)=>typeof v==='string' && /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(v);
const object=(v)=>v!==null && typeof v==='object' && !Array.isArray(v);
const kinds=['licence_front','licence_back','vehicle_registration','vehicle_photo'];
const checks=['licence_identity_matches','licence_current','licence_class_permits_vehicle','vehicle_registration_valid','vehicle_evidence_matches','capacity_checked'];
const reasons=['unreadable_licence','expired_licence','licence_identity_mismatch','licence_class_mismatch','registration_unconfirmed','vehicle_evidence_invalid','capacity_mismatch','contact_reviewer'];
const text=(value,max=300)=>{if(typeof value!=='string' || value.length>max)throw new Error('Invalid driver review result');return value;};
function summary(row){
 if(!uuid(row?.requestId) || !Number.isFinite(Date.parse(row.submittedAt)))throw new Error('Invalid driver review result');
 return{requestId:row.requestId,fullName:text(row.fullName,120),studentNo:text(row.studentNo,64),campusName:text(row.campusName),universityName:text(row.universityName),submittedAt:text(row.submittedAt,40)};
}
function inputFor(input){
 if(!object(input) || !['queue','application','document','decision'].includes(input.operation))throw new ReviewError(400,'Choose a driver review operation.');
 const fields=input.operation==='queue'?['operation']:input.operation==='application'?['operation','requestId']:input.operation==='document'?['operation','requestId','kind']
  :['operation','operationId','requestId','decision','checks','reasonCode','approvedVehicleTypes','approvedCapacity'];
 if(Object.keys(input).some(key=>!fields.includes(key)) || (input.operation!=='queue' && !uuid(input.requestId))
   || (input.operation==='document' && !kinds.includes(input.kind)))throw new ReviewError(400,'Check the driver review request.');
 if(input.operation==='decision'){
  if(!uuid(input.operationId) || !['verified','rejected'].includes(input.decision) || !object(input.checks)
   || Object.entries(input.checks).some(([key,value])=>!checks.includes(key) || typeof value!=='boolean'))throw new ReviewError(400,'Check the driver review confirmations.');
  if(input.decision==='verified'){
   const types=input.approvedVehicleTypes;
   if(input.reasonCode!=null || checks.some(key=>input.checks[key]!==true) || !Array.isArray(types) || types.length<1 || types.length>2
    || new Set(types).size!==types.length || types.some(type=>!['car','motorcycle'].includes(type))
    || !Number.isSafeInteger(input.approvedCapacity) || input.approvedCapacity<1 || input.approvedCapacity>8)throw new ReviewError(400,'Complete every driver check, vehicle class and capacity.');
  }else if(!reasons.includes(input.reasonCode) || input.approvedCapacity!=null || input.approvedVehicleTypes!=null)throw new ReviewError(400,'Choose actionable driver resubmission guidance.');
 }
 return{...input,requestId:input.requestId?.toLowerCase(),operationId:input.operationId?.toLowerCase()};
}
export function createDriverStaffHandler({admin,issuer,secrets,allowedOrigins=/** @type {string[]} */([]),now=()=>Date.now()}){
 if(typeof issuer!=='string' || !issuer.endsWith('/auth/v1'))throw new Error('Configure the staff authentication issuer.');
 return async(request)=>{
  const origin=request.headers.get('origin'),cors=origin && allowedOrigins.includes(origin)?{'access-control-allow-origin':origin,'access-control-expose-headers':'date, x-preview-expires-at',vary:'Origin'}:{};
  const headers={'cache-control':'no-store, private',pragma:'no-cache','x-content-type-options':'nosniff',...cors};
  const reply=(status,body)=>new Response(JSON.stringify(body),{status,headers:{...headers,'content-type':'application/json'}});
  if(origin && !allowedOrigins.includes(origin))return reply(403,{error:'Origin is unavailable.'});
  if(request.method==='OPTIONS')return new Response(null,{status:204,headers:{...cors,'access-control-allow-methods':'POST','access-control-allow-headers':'authorization, apikey, content-type, x-client-info'}});
  if(request.method!=='POST')return reply(405,{error:'Use POST to review driver verification.'});
  try{
   const bearer=request.headers.get('authorization')?.match(/^Bearer ([^\s]+)$/i)?.[1];
   const context=await reviewerContext(admin,bearer,issuer,now());
   const input=inputFor(await readReviewJson(request));
   const authority={p_reviewer_id:context.reviewerId,p_mfa_verified:true};
   if(input.operation==='decision'){
    const result=await admin.rpc('review_driver_verification',{...authority,p_operation_id:input.operationId,p_request_id:input.requestId,
     p_decision:input.decision,p_reason_code:input.reasonCode??null,p_checks:input.checks,
     p_approved_vehicle_types:input.decision==='verified'?[...input.approvedVehicleTypes].sort():null,p_approved_capacity:input.approvedCapacity??null});
    if(result.error?.code==='42501')throw new ReviewError(403,'This driver review is unavailable for your account.');
    if(['22023','23505'].includes(result.error?.code))throw new ReviewError(409,'The driver application changed. Refresh the queue before continuing.');
    if(result.error || result.data!==input.operationId || now()>=context.expiresAt)throw new Error('Driver decision outcome unavailable');
    return reply(200,{operationId:result.data,status:input.decision});
   }
   const name=input.operation==='queue'?'get_driver_review_queue':input.operation==='application'?'open_driver_review':'open_driver_review_document';
   const result=await admin.rpc(name,{...authority,...(input.requestId?{p_request_id:input.requestId}:{}),...(input.kind?{p_kind:input.kind}:{})});
   if(result.error)throw new Error('Driver review unavailable');const data=result.data;
   if(data?.allowed!==true)throw new ReviewError(403,'This driver review is unavailable for your account.');
   const expiresAt=Math.min(context.expiresAt,now()+30000);
   if(expiresAt<=now())throw new ReviewError(401,'Sign in again to continue.');
   if(input.operation==='queue'){
    if(!Array.isArray(data.items) || data.items.length>50)throw new Error('Invalid driver queue result');
    return reply(200,{items:data.items.map(summary),expiresAt});
   }
   if(input.operation==='application'){
    if(data.requestId!==input.requestId || !uuid(data.ownerId) || !uuid(data.vehicleId) || data.keyVersion!==secrets.keyVersion
     || typeof data.sealedDetails!=='string' || !/^(?:[0-9a-f]{2}){29,8192}$/i.test(data.sealedDetails)
     || !['car','motorcycle'].includes(data.vehicleType) || !Number.isSafeInteger(data.passengerCapacity) || data.passengerCapacity<1 || data.passengerCapacity>8
     || !Array.isArray(data.documentKinds) || data.documentKinds.some(kind=>!kinds.includes(kind)))throw new Error('Invalid driver application result');
    const details=await openDriverDetails({userId:data.ownerId,vehicleId:data.vehicleId,requestId:input.requestId,keyVersion:data.keyVersion,
     encryptionKeyBase64:secrets.encryptionKeyBase64,sealedDetails:Uint8Array.from(data.sealedDetails.match(/../g),hex=>parseInt(hex,16))});
    if(details.licenceClass!==data.licenceClass || details.expiresOn!==data.expiresOn)throw new Error('Driver snapshot mismatch');
    if(now()>=context.expiresAt || now()>=expiresAt)throw new ReviewError(410,'This driver preview expired. Refresh the application.');
    const application={...summary(data),email:text(data.email,320),details,vehicle:{type:data.vehicleType,model:text(data.model,100),color:text(data.color,40),passengerCapacity:data.passengerCapacity},documentKinds:[...data.documentKinds].sort()};
    const reviewVersion=await reviewRevision({value:application,kind:'driver',reviewerId:context.reviewerId,...secrets});
    if(now()>=expiresAt)throw new ReviewError(410,'This driver preview expired. Refresh the application.');
    return reply(200,{...application,reviewVersion,decisionOperationId:crypto.randomUUID(),expiresAt});
   }
   const extension=data.mimeType==='image/jpeg'?'jpg':data.mimeType==='image/png'?'png':null;
   const path=`driver/${input.requestId}/${input.kind}.${extension}`;
   if(!extension || data.path!==path || data.kind!==input.kind || !Number.isSafeInteger(data.size) || data.size<1 || data.size>500000)throw new Error('Invalid driver document result');
   const download=await admin.storage.from('verification-evidence').download(path);
   if(download.error || !download.data)throw new ReviewError(410,'This driver evidence is unavailable. Refresh the application.');
   if(now()>=context.expiresAt || now()>=expiresAt)throw new ReviewError(410,'This driver preview expired. Refresh the application.');
   if(download.data.size!==data.size || download.data.size>500000)throw new Error('Invalid driver evidence bytes');
   return new Response(download.data,{headers:{...headers,'content-type':data.mimeType,'content-disposition':`inline; filename="driver-evidence.${extension}"`,
    'content-security-policy':"default-src 'none'; frame-ancestors 'none'",'x-preview-expires-at':String(expiresAt)}});
  }catch(error){return reply(error instanceof ReviewError?error.status:503,{error:error instanceof ReviewError?error.message:'Driver review could not be confirmed. Refresh its status before continuing.'});}
 };
}
