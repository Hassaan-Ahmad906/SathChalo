import {readReviewJson,reviewerContext,ReviewError} from './staff-review-handler.mjs';
const uuid=v=>typeof v==='string'&&/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(v);
const text=v=>typeof v==='string'&&v.trim().length>=10&&v.length<=1000&&![...v].some(c=>c.charCodeAt(0)<32||c.charCodeAt(0)===127);
const modes={
  campuses:['role'],dashboard:['campusId'],reports:['campusId'],report:['reportId'],
  reviewReport:['reportId','operationId','decision','reason'],appeals:['campusId'],
  reviewAppeal:['appealId','operationId','accept','reason'],system:[],
  assign:['operationId','userId','role','campusId','active','expiresAt','reason'],
  resolve:['operationId','kind'],
  coverage:[],support:[],setSupport:['assignmentId','name','email','phone','location','hours','published'],
  members:['campusId','query','after'],member:['userId'],directory:['campusId'],
  control:['operationId','userId','action','reason'],resolveMember:['operationId'],
};
function input(value){
  if(!value||typeof value!=='object'||Array.isArray(value)||!Object.hasOwn(modes,value.operation)
    ||Object.keys(value).some(k=>k!=='operation'&&!modes[value.operation].includes(k))
    ||modes[value.operation].some(k=>!Object.hasOwn(value,k)))throw new ReviewError(400,'Check the workspace request.');
  for(const key of ['campusId','reportId','appealId','operationId','userId','assignmentId'])if(Object.hasOwn(value,key)&&!uuid(value[key]))throw new ReviewError(400,'Check the selected record.');
  if(value.operation==='members'&&(typeof value.query!=='string'||value.query.length>80||/[\x00-\x1f\x7f]/.test(value.query)||(value.after!==null&&!uuid(value.after))))throw new ReviewError(400,'Check member search.');
  if(value.operation==='control'&&!['suspend','restore','revoke_driver','allow_driver_reapply'].includes(value.action))throw new ReviewError(400,'Choose a member action.');
  if(value.operation==='setSupport'){
    for(const [key,max] of [['name',120],['email',254],['phone',24],['location',180],['hours',120]])
      if(typeof value[key]!=='string'||value[key].length>max||/[\x00-\x1f\x7f]/.test(value[key]))throw new ReviewError(400,'Check the contact details.');
    if(value.name.trim().length<2||typeof value.published!=='boolean'||(value.published&&!value.email.trim()&&!value.phone.trim()))throw new ReviewError(400,'Add an office name and a work contact.');
  }
  if(Object.hasOwn(value,'reason')&&!text(value.reason))throw new ReviewError(400,'Explain the decision in 10 to 1000 characters.');
  if(value.operation==='campuses'&&!['university_admin','coordinator','system_admin'].includes(value.role))throw new ReviewError(400,'Choose an assigned staff role.');
  if(value.operation==='reviewReport'&&!['warn','suspend','dismiss'].includes(value.decision))throw new ReviewError(400,'Choose a report decision.');
  if(value.operation==='reviewAppeal'&&typeof value.accept!=='boolean')throw new ReviewError(400,'Choose an appeal decision.');
  if(value.operation==='resolve'&&!['report','appeal','staff'].includes(value.kind))throw new ReviewError(400,'Choose a workspace action.');
  if(value.operation==='assign'&&(!['university_admin','coordinator'].includes(value.role)||typeof value.active!=='boolean'
    ||typeof value.expiresAt!=='string'||!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,3})?Z$/.test(value.expiresAt)
    ||!Number.isFinite(Date.parse(value.expiresAt))))throw new ReviewError(400,'Choose a campus staff role and expiry.');
  return value;
}
function rpcFor(i,actor){
  const scope={p_actor:actor,p_mfa:true};
  switch(i.operation){
    case 'campuses':return ['get_staff_campuses',{...scope,p_role:i.role}];
    case 'dashboard':return ['get_campus_dashboard',{...scope,p_campus:i.campusId}];
    case 'reports':return ['get_report_queue',{...scope,p_campus:i.campusId}];
    case 'report':return ['get_report_detail',{...scope,p_report:i.reportId}];
    case 'reviewReport':return ['review_report',{...scope,p_report:i.reportId,p_operation:i.operationId,p_action:i.decision,p_reason:i.reason.trim()}];
    case 'appeals':return ['get_appeal_queue',{...scope,p_campus:i.campusId}];
    case 'reviewAppeal':return ['review_moderation_appeal',{...scope,p_appeal:i.appealId,p_operation:i.operationId,p_accept:i.accept,p_reason:i.reason.trim()}];
    case 'system':return ['get_system_staff',scope];
    case 'coverage':return ['get_staff_coverage',scope];
    case 'members':return ['get_campus_members',{...scope,p_campus:i.campusId,p_query:i.query.trim(),p_after:i.after}];
    case 'member':return ['get_campus_member',{...scope,p_user:i.userId}];
    case 'directory':return ['get_campus_staff_directory',{...scope,p_campus:i.campusId}];
    case 'control':return ['control_campus_member',{...scope,p_operation:i.operationId,p_user:i.userId,p_action:i.action,p_reason:i.reason.trim()}];
    case 'resolveMember':return ['resolve_member_control',{...scope,p_operation:i.operationId}];
    case 'support':return ['get_reviewer_support_contacts',scope];
    case 'setSupport':return ['set_reviewer_support_contact',{...scope,p_assignment:i.assignmentId,p_name:i.name,p_email:i.email,p_phone:i.phone,p_location:i.location,p_hours:i.hours,p_published:i.published}];
    case 'resolve':return ['resolve_staff_workflow',{...scope,p_operation:i.operationId,p_kind:i.kind}];
    case 'assign':return ['set_campus_staff',{...scope,p_operation:i.operationId,p_user:i.userId,p_role:i.role,p_campus:i.campusId,p_active:i.active,p_expires:i.expiresAt,p_reason:i.reason.trim()}];
  }
}
const object=v=>{if(!v||typeof v!=='object'||Array.isArray(v))throw Error('Invalid workspace result');return v;};
const str=(v,max)=>{if(typeof v!=='string'||v.length>max)throw Error('Invalid workspace text');return v;};
const identifier=v=>{if(!uuid(v))throw Error('Invalid workspace record');return v;};
const nullable=(v,parse)=>v===null?null:parse(v);
const stamp=v=>{str(v,40);if(!Number.isFinite(Date.parse(v)))throw Error('Invalid workspace date');return v;};
const bool=v=>{if(typeof v!=='boolean')throw Error('Invalid workspace state');return v;};
const choice=(v,options)=>{if(!options.includes(v))throw Error('Invalid workspace choice');return v;};
const count=v=>{if(!Number.isSafeInteger(v)||v<0||v>5000)throw Error('Invalid workspace count');return v;};
const rows=(v,max,parse)=>{if(!Array.isArray(v)||v.length>max)throw Error('Invalid workspace list');return v.map(x=>parse(object(x)));};
function contract(operation,v){
  switch(operation){
    case 'members':object(v);return {items:rows(v.items,50,x=>({id:identifier(x.id),name:str(x.name,120),studentNo:str(x.studentNo,80),status:choice(x.status,['draft','pending','verified','rejected','suspended','deactivated']),driving:nullable(x.driving,y=>choice(y,['draft','pending','verified','rejected','suspended','revoked']))})),next:nullable(v.next,identifier)};
    case 'directory':return rows(v,120,x=>({id:identifier(x.id),userId:identifier(x.userId),name:str(x.name,120),role:choice(x.role,['university_admin','coordinator']),active:bool(x.active),expiresAt:nullable(x.expiresAt,stamp),canEdit:bool(x.canEdit)}));
    case 'control':object(v);return {id:identifier(v.id),operationId:identifier(v.operationId),action:choice(v.action,['suspend','restore','revoke_driver','allow_driver_reapply'])};
    case 'resolveMember':object(v);if(v.found===false)return {found:false};if(v.found!==true)throw Error('Invalid action status');return {found:true,result:contract('control',v.result)};
    case 'member':object(v);if(v.ratingAverage!==null&&(typeof v.ratingAverage!=='number'||!Number.isFinite(v.ratingAverage)||v.ratingAverage<1||v.ratingAverage>5))throw Error('Invalid rating');return {
      id:identifier(v.id),name:str(v.name,120),studentNo:str(v.studentNo,80),status:choice(v.status,['draft','pending','verified','rejected','suspended','deactivated']),campusId:identifier(v.campusId),universityId:identifier(v.universityId),validUntil:nullable(v.validUntil,stamp),
      driving:nullable(v.driving,y=>choice(y,['draft','pending','verified','rejected','suspended','revoked'])),vehicles:rows(v.vehicles,50,x=>({id:identifier(x.id),model:str(x.model,100),color:str(x.color,40),type:choice(x.type,['car','motorcycle']),status:choice(x.status,['draft','pending','verified','rejected','suspended','revoked'])})),
      ratingCount:count(v.ratingCount),ratingAverage:v.ratingAverage,histogram:rows(v.histogram,5,x=>({score:choice(x.score,[1,2,3,4,5]),count:count(x.count)})),reviews:rows(v.reviews,10,x=>({score:choice(x.score,[1,2,3,4,5]),comment:nullable(x.comment,y=>str(y,500)),createdAt:stamp(x.createdAt)})),
      completedRides:count(v.completedRides),cancelledRides:count(v.cancelledRides),completedBookings:count(v.completedBookings),canControl:bool(v.canControl),canRestore:bool(v.canRestore)};
    case 'support':return rows(v,120,x=>({assignmentId:identifier(x.assignmentId),campusName:str(x.campusName,180),universityName:str(x.universityName,180),
      name:str(x.name,120),email:str(x.email,254),phone:str(x.phone,24),location:str(x.location,180),hours:str(x.hours,120),published:bool(x.published)}));
    case 'setSupport':object(v);if(v.saved!==true)throw Error('Invalid support result');return {saved:true};
    case 'coverage':return rows(v,1000,x=>({id:identifier(x.id),universityId:identifier(x.universityId),name:str(x.name,180),universityName:str(x.universityName,180),
      reviewers:count(x.reviewers),coordinators:count(x.coordinators),students:count(x.students),drivers:count(x.drivers),coordinatorQueue:count(x.coordinatorQueue),adminQueue:count(x.adminQueue),canReview:bool(x.canReview),canManageStaff:bool(x.canManageStaff)}));
    case 'campuses':return rows(v,1000,x=>({id:identifier(x.id),universityId:identifier(x.universityId),name:str(x.name,180),universityName:str(x.universityName,180)}));
    case 'dashboard':object(v);return {activeRides:count(v.activeRides),completedRides:count(v.completedRides),cancelledRides:count(v.cancelledRides),
      studentQueue:count(v.studentQueue),driverQueue:count(v.driverQueue),minimumStudents:choice(v.minimumStudents,[5]),windowDays:choice(v.windowDays,[30]),
      demand:rows(v.demand,100,x=>({area:str(x.area,100),period:choice(x.period,['Morning','Afternoon','Evening','Night']),requests:count(x.requests)}))};
    case 'reports':return rows(v,50,x=>({id:identifier(x.id),category:choice(x.category,['unsafe_driving','harassment','misconduct','no_show','other']),createdAt:stamp(x.createdAt)}));
    case 'report':object(v);return {id:identifier(v.id),category:choice(v.category,['unsafe_driving','harassment','misconduct','no_show','other']),
      details:str(v.details,1000),status:choice(v.status,['open','resolved','dismissed']),createdAt:stamp(v.createdAt),reporter:str(v.reporter,120),counterpart:str(v.counterpart,120),
      decision:nullable(v.decision,x=>str(x,1000)),messages:rows(v.messages,30,x=>({role:choice(x.role,['Reporter','Counterpart']),body:str(x.body,2000),createdAt:stamp(x.createdAt)}))};
    case 'reviewReport':object(v);return {reportId:identifier(v.reportId),status:choice(v.status,['resolved','dismissed'])};
    case 'appeals':return rows(v,200,x=>({id:identifier(x.id),action:choice(x.action,['warn','suspend']),reason:str(x.reason,1000),details:str(x.details,1000),createdAt:stamp(x.createdAt)}));
    case 'reviewAppeal':object(v);return {id:identifier(v.id),status:choice(v.status,['accepted','denied'])};
    case 'assign':object(v);return {id:identifier(v.id),active:bool(v.active)};
    case 'resolve':object(v);if(v.found===false)return {found:false};if(v.found!==true)throw Error('Invalid action status');
      return {found:true,operationId:identifier(v.operationId),kind:choice(v.kind,['report','appeal','staff']),id:identifier(v.id),
        status:nullable(v.status,x=>choice(x,['resolved','dismissed','accepted','denied'])),active:nullable(v.active,bool)};
    case 'system':object(v);return {
      assignments:rows(v.assignments,120,x=>({id:identifier(x.id),userId:identifier(x.userId),role:choice(x.role,['university_admin','coordinator','system_admin']),
        campusId:nullable(x.campusId,identifier),active:bool(x.active),expiresAt:nullable(x.expiresAt,stamp)})),
      audit:rows(v.audit,100,x=>({id:identifier(x.id),actorId:nullable(x.actorId,identifier),action:str(x.action,100),targetType:str(x.targetType,80),
        targetId:nullable(x.targetId,identifier),reason:nullable(x.reason,y=>str(y,2000)),createdAt:stamp(x.createdAt)})),
    };
    default:throw Error('Invalid workspace contract');
  }
}
export function createStaffWorkflows({admin,issuer,allowedOrigins=/** @type {string[]} */([]),now=Date.now}){
  return async request=>{
    const origin=request.headers.get('origin'),cors=origin&&allowedOrigins.includes(origin)?{'access-control-allow-origin':origin,vary:'Origin'}:{};
    const headers={'content-type':'application/json','cache-control':'no-store, private',pragma:'no-cache','x-content-type-options':'nosniff','access-control-expose-headers':'date',...cors};
    const reply=(status,body)=>new Response(JSON.stringify(body),{status,headers});
    if(origin&&!allowedOrigins.includes(origin))return reply(403,{error:'Workspace access unavailable.'});
    if(request.method==='OPTIONS')return new Response(null,{status:204,headers:{...cors,'access-control-allow-methods':'POST','access-control-allow-headers':'authorization, apikey, content-type, x-client-info'}});
    if(request.method!=='POST')return reply(405,{error:'Use a workspace request.'});
    try{
      const i=input(await readReviewJson(request)),bearer=request.headers.get('authorization')?.match(/^Bearer ([^\s]+)$/i)?.[1];
      const actor=await reviewerContext(admin,bearer,issuer,now());
      const [name,args]=rpcFor(i,actor.reviewerId),result=await admin.rpc(name,args);
      if(result.error){const status={'42501':403,'22023':400,'23505':409,'55000':409,'54000':429}[result.error.code]??503;
        throw new ReviewError(status,'Workspace action unavailable. Refresh access or check the current record.');}
      if(result.data==null||typeof result.data!=='object'||JSON.stringify(result.data).length>450000)throw new Error('Invalid workspace result.');
      return reply(200,{result:contract(i.operation,result.data),expiresAt:new Date(Math.min(now()+60000,actor.expiresAt)).toISOString()});
    }catch(error){return reply(error instanceof ReviewError?error.status:503,{error:error instanceof ReviewError?error.message:'Workspace temporarily unavailable.'});}
  };
}
