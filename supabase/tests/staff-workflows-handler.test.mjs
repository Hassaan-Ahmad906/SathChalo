import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createStaffWorkflows} from '../functions/_shared/staff-workflows.mjs';
import {id} from './booking-fixture.mjs';
const now=Date.parse('2026-12-13T12:00:00Z'),issuer='https://example.test/auth/v1',actor=id(7);
function fixture({claims={},user={},rpcError=null,result={assignments:[],audit:[]}}={}){
  const calls=[];
  const admin={auth:{getUser:async()=>({error:null,data:{user:{id:actor,email:'synthetic.staff@example.test',email_confirmed_at:'2026-01-01',factors:[{factor_type:'totp',status:'verified'}],...user}}}),
    getClaims:async()=>({error:null,data:{claims:{sub:actor,iss:issuer,aud:'authenticated',role:'authenticated',aal:'aal2',session_id:id(40),
      exp:now/1000+100,iat:now/1000-10,amr:[{method:'totp'}],...claims}}})},
    rpc:async(name,args)=>{calls.push({name,args});return {data:result,error:rpcError};}};
  const handler=createStaffWorkflows({admin,issuer,allowedOrigins:['http://localhost:8083'],now:()=>now});
  return {calls,request:(input={operation:'system'},headers={})=>handler(new Request('https://example.test/staff-workflows',{
    method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer synthetic.session',...headers},body:JSON.stringify(input)}))};
}

test('reviewer contact changes use signed identity, reject forged authority and whitelist public fields',async()=>{
  const body={operation:'setSupport',assignmentId:id(31),name:'Synthetic office',email:'office@example.test',phone:'',location:'',hours:'',published:true};
  const f=fixture({result:{saved:true,privateCredential:'PRIVATE'}}),r=await f.request(body);
  assert.equal(r.status,200);assert.deepEqual((await r.json()).result,{saved:true});
  assert.deepEqual(f.calls[0],{name:'set_reviewer_support_contact',args:{p_actor:actor,p_mfa:true,p_assignment:id(31),p_name:body.name,p_email:body.email,p_phone:'',p_location:'',p_hours:'',p_published:true}});
  for(const change of [{actorId:id(99)},{mfa:true},{email:'office@example.test\nbcc:evil'},{published:'true'}]){
    const g=fixture();assert.equal((await g.request({...body,...change})).status,400);assert.equal(g.calls.length,0);
  }
  const weak=fixture({claims:{aal:'aal1'}});assert.equal((await weak.request(body)).status,403);assert.equal(weak.calls.length,0);
});
test('staff operations derive actor and MFA exclusively from online account and verified signed TOTP claims',async()=>{
  for(const options of [{claims:{aal:'aal1'}},{claims:{amr:[{method:'password'}]}},{claims:{sub:id(8)}},{claims:{iss:'https://wrong.test/auth/v1'}},
    {claims:{exp:now/1000-1}},{user:{factors:[]}},{user:{is_anonymous:true}},{user:{email_confirmed_at:null}},
    {user:{banned_until:'2099-01-01'}},{user:{deleted_at:'2026-01-01'}}]){
    const f=fixture(options),r=await f.request();assert.ok([401,403].includes(r.status));assert.equal(f.calls.length,0);
  }
  const f=fixture(),r=await f.request();assert.equal(r.status,200);assert.deepEqual(f.calls[0],{name:'get_system_staff',args:{p_actor:actor,p_mfa:true}});
  assert.equal(r.headers.get('cache-control'),'no-store, private');assert.equal((await r.json()).expiresAt,'2026-12-13T12:01:00.000Z');
});
test('forged authority, unknown fields, invalid roles/actions and arbitrary URLs are rejected before RPC',async()=>{
  for(const body of [{operation:'system',actorId:actor},{operation:'system',mfa:true},{operation:'unknown'},
    {operation:'reviewReport',reportId:id(9),operationId:id(10),decision:'approve',reason:'Synthetic decision reason.'},
    {operation:'campuses',role:'owner'},{operation:'dashboard',campusId:'https://outside.test'}]){
    const f=fixture();assert.equal((await f.request(body)).status,400);assert.equal(f.calls.length,0);
  }
});
test('browser origins are allowlisted and bearer absence cannot reach a privileged database operation',async()=>{
  const f=fixture();assert.equal((await f.request(undefined,{Origin:'https://untrusted.test'})).status,403);
  assert.equal((await f.request(undefined,{Authorization:''})).status,401);assert.equal(f.calls.length,0);
  const r=await f.request(undefined,{Origin:'http://localhost:8083'});assert.equal(r.status,200);assert.equal(r.headers.get('access-control-allow-origin'),'http://localhost:8083');
});
test('case decisions route only validated references and the signed staff identity; output is whitelisted',async()=>{
  const f=fixture({result:{reportId:id(90),status:'resolved',privateCredential:'PRIVATE'}});
  const r=await f.request({operation:'reviewReport',reportId:id(90),operationId:id(91),decision:'warn',reason:'Synthetic campus decision.'});
  assert.equal(r.status,200);assert.deepEqual(f.calls[0],{name:'review_report',args:{p_actor:actor,p_mfa:true,p_report:id(90),p_operation:id(91),p_action:'warn',p_reason:'Synthetic campus decision.'}});
  assert.deepEqual((await r.json()).result,{reportId:id(90),status:'resolved'});
});
test('coordinator output enforces suppression metadata and cannot return individual identities',async()=>{
  const f=fixture({result:{activeRides:2,completedRides:1,cancelledRides:0,studentQueue:1,driverQueue:0,minimumStudents:5,windowDays:30,
    demand:[{area:'Unmapped public stops',period:'Morning',requests:5,userId:'PRIVATE'}],phone:'PRIVATE'}});
  const r=await f.request({operation:'dashboard',campusId:id(21)});assert.equal(r.status,200);assert.equal(JSON.stringify(await r.json()).includes('PRIVATE'),false);
});
test('case and appeal views whitelist evidence and never forward unknown provider fields',async()=>{
  const f=fixture({result:{id:id(90),category:'harassment',details:'Synthetic private concern.',status:'open',createdAt:'2026-12-13T11:00:00Z',reporter:'Synthetic Student',counterpart:'Synthetic Driver',decision:null,
    messages:[{role:'Reporter',body:'Synthetic case context.',createdAt:'2026-12-13T11:00:00Z',token:'PRIVATE'}],encryptedIdentity:'PRIVATE'}});
  const r=await f.request({operation:'report',reportId:id(90)});assert.equal(r.status,200);assert.equal(JSON.stringify(await r.json()).includes('PRIVATE'),false);
  const a=fixture({result:[{id:id(91),action:'suspend',reason:'Synthetic review reason.',details:'Synthetic private appeal.',createdAt:'2026-12-13T11:00:00Z',identity:'PRIVATE'}]});
  assert.equal(JSON.stringify(await (await a.request({operation:'appeals',campusId:id(21)})).json()).includes('PRIVATE'),false);
});
test('provider failures and malformed contracts expose fixed errors; no automatic write replay',async()=>{
  for(const options of [{rpcError:{code:'42501',message:'PRIVATE'}},{rpcError:{code:'XX000',message:'PRIVATE'}},{result:{wrong:'PRIVATE'}}]){
    const f=fixture(options),r=await f.request();assert.ok([403,503].includes(r.status));assert.equal(JSON.stringify(await r.json()).includes('PRIVATE'),false);assert.equal(f.calls.length,1);
  }
});
test('staff assignment and appeal decisions validate their separate bounded input contracts',async()=>{
  const f=fixture({result:{id:id(90),active:true}}),body={operation:'assign',operationId:id(91),userId:id(92),role:'coordinator',campusId:id(21),active:true,expiresAt:'2027-01-01T00:00:00Z',reason:'Synthetic staff assignment.'};
  assert.equal((await f.request(body)).status,200);assert.equal(f.calls[0].args.p_user,id(92));
  assert.equal((await f.request({...body,role:'system_admin'})).status,400);
  const a=fixture({result:{id:id(90),status:'accepted'}});assert.equal((await a.request({operation:'reviewAppeal',appealId:id(90),operationId:id(91),accept:true,reason:'Synthetic appeal decision.'})).status,200);
});
test('workspace status resolution is actor-bound and drops all unrelated provider material',async()=>{
  const f=fixture({result:{found:true,operationId:id(91),kind:'report',id:id(90),status:'resolved',active:null,token:'PRIVATE'}});
  const r=await f.request({operation:'resolve',operationId:id(91),kind:'report'});assert.equal(r.status,200);
  assert.deepEqual(f.calls[0],{name:'resolve_staff_workflow',args:{p_actor:actor,p_mfa:true,p_operation:id(91),p_kind:'report'}});
  assert.equal(JSON.stringify(await r.json()).includes('PRIVATE'),false);
});

test('coverage uses signed identity and whitelists only university-scoped operational counts',async()=>{
 const row={id:id(21),universityId:id(11),name:'Synthetic campus',universityName:'Synthetic university',reviewers:0,coordinators:1,students:3,drivers:2,coordinatorQueue:5,adminQueue:0,canReview:true,canManageStaff:true};
 const f=fixture({result:[{...row,privateIdentity:'PRIVATE'}]});const r=await f.request({operation:'coverage'});assert.equal(r.status,200);assert.deepEqual((await r.json()).result,[row]);assert.deepEqual(f.calls[0],{name:'get_staff_coverage',args:{p_actor:actor,p_mfa:true}});
 const g=fixture({result:[{...row,reviewers:-1}]});assert.equal((await g.request({operation:'coverage'})).status,503);
});

test('member operations whitelist campus data and bind all authority to the signed staff session',async()=>{
 const member={id:id(1),name:'Synthetic Driver',studentNo:'S-1',status:'verified',driving:'verified'};
 let f=fixture({result:{items:[{...member,cnic:'PRIVATE'}],next:null}}),r=await f.request({operation:'members',campusId:id(21),query:'Synthetic',after:null});assert.equal(r.status,200);assert.deepEqual((await r.json()).result,{items:[member],next:null});assert.equal(f.calls[0].args.p_actor,actor);
 f=fixture({result:[{id:id(31),userId:id(8),name:'Reviewer office',role:'university_admin',active:true,expiresAt:null,canEdit:true,privateEmail:'PRIVATE'}]});r=await f.request({operation:'directory',campusId:id(21)});assert.equal(r.status,200);assert.equal(JSON.stringify(await r.json()).includes('PRIVATE'),false);
 for(const body of [{operation:'control',operationId:id(90),userId:id(1),action:'delete_user',reason:'Synthetic reason text.'},{operation:'members',campusId:id(21),query:'x'.repeat(81),after:null},{operation:'members',campusId:id(21),query:'ok',after:'bad'},{operation:'member',userId:id(1),campusId:id(21)},{operation:'control',operationId:id(90),userId:id(1),action:'suspend',reason:'Synthetic reason text.',actorId:id(9)}]){const bad=fixture();assert.equal((await bad.request(body)).status,400);assert.equal(bad.calls.length,0);}
});
test('member control and uncertain lookup return only exact receipt fields without credentials',async()=>{
 const body={operation:'control',operationId:id(91),userId:id(1),action:'suspend',reason:'Synthetic campus restriction reason.'},result={id:id(1),operationId:id(91),action:'suspend'};
 const f=fixture({result:{...result,secret:'PRIVATE'}}),r=await f.request(body);assert.equal(r.status,200);assert.deepEqual((await r.json()).result,result);assert.deepEqual(f.calls[0],{name:'control_campus_member',args:{p_actor:actor,p_mfa:true,p_operation:id(91),p_user:id(1),p_action:'suspend',p_reason:body.reason}});
 const g=fixture({result:{found:true,result:{...result,secret:'PRIVATE'}}}),found=await g.request({operation:'resolveMember',operationId:id(91)});assert.deepEqual((await found.json()).result,{found:true,result});
});
