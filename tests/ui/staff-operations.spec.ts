import {test,expect,type Page} from '@playwright/test';
import {staffProvider} from '../support/staff-provider';
import {corsHeaders,signIn,mockProvider,user} from '../support/auth-provider';
const id=(n:number)=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
test.setTimeout(60000);
const profile=()=>({id:id(901),name:'Synthetic Driver',studentNo:'S-901',status:'verified',driving:'verified',campusId:id(21),universityId:id(11),validUntil:'2099-01-01T00:00:00Z',vehicles:[{id:id(31),model:'Synthetic Car',color:'White',type:'car',status:'verified'}],ratingCount:4,ratingAverage:4.5,histogram:[5,4,3,2,1].map(score=>({score,count:score>=4?2:0})),reviews:[{score:5,comment:'Reliable public pickup.',createdAt:'2026-12-26T05:00:00Z'}],completedRides:6,cancelledRides:1,completedBookings:3,canControl:true,canRestore:true});
async function provider(page:Page,role:'university_admin'|'coordinator'|'system_admin'='coordinator'){
 await staffProvider(page,{verified:true,role});
 const state={calls:[] as Record<string,unknown>[],restricted:false,short:false,lost:false,operation:'',denied:false,wrongCampus:false};
 await page.route('https://sathchalo-browser-test.supabase.co/functions/v1/staff-workflows',async route=>{
  if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers:corsHeaders});
  const i=route.request().postDataJSON();state.calls.push(i);expect(i).not.toHaveProperty('actorId');expect(i).not.toHaveProperty('mfa');
  const reply=(result:unknown)=>route.fulfill({headers:{...corsHeaders,date:new Date().toUTCString(),'access-control-expose-headers':'date'},json:{result,expiresAt:new Date(Date.now()+(state.short&&i.operation==='member'?2500:60000)).toISOString()}});
  if(state.denied)return route.fulfill({headers:corsHeaders,status:403,json:{error:'PRIVATE SERVER ERROR'}});
  const coverage={id:id(21),universityId:id(11),name:'Demo Campus',universityName:'Demo University',reviewers:role==='university_admin'?1:0,coordinators:role==='system_admin'?0:1,students:2,drivers:1,coordinatorQueue:role==='coordinator'?3:0,adminQueue:role==='system_admin'?3:0,canReview:true,canManageStaff:role!=='university_admin'};
  switch(i.operation){
   case 'coverage':return reply(role==='system_admin'?[coverage,{...coverage,id:id(22),universityId:id(12),name:'Other Campus',universityName:'Other University',students:0,drivers:0,adminQueue:0}]:[coverage]);
   case 'members':return reply({items:i.query&&i.query!=='Synthetic'?[]:[{id:id(901),name:'Synthetic Driver',studentNo:'S-901',status:state.restricted?'suspended':'verified',driving:'verified'}],next:null});
   case 'member':return reply({...profile(),status:state.restricted?'suspended':'verified',campusId:state.wrongCampus?id(22):id(21)});
   case 'directory':return reply([{id:id(84),userId:id(903),name:'Synthetic reviewer',role:'university_admin',active:true,expiresAt:'2099-01-01T00:00:00Z',canEdit:true}]);
   case 'assign':return reply({id:id(84),active:i.active});
   case 'control':state.operation=i.operationId;state.restricted=true;return state.lost?route.fulfill({headers:corsHeaders,status:503,json:{error:'PRIVATE SERVER ERROR'}}):reply({id:id(901),operationId:i.operationId,action:i.action});
   case 'resolveMember':return reply({found:true,result:{id:id(901),operationId:state.operation,action:'suspend'}});
   default:throw Error('Unexpected operations request.');
  }
 });return state;
}
async function open(page:Page,label='University operations'){
 await signIn(page);await page.getByRole('button',{name:'Staff workspace',exact:true}).click();await page.getByLabel('Authenticator code',{exact:true}).fill('123456');await page.getByRole('button',{name:'Verify & enter workspace',exact:true}).click();await page.getByRole('button',{name:label,exact:true}).click();await expect(page.getByTestId('screen-staff-operations')).toBeVisible();
}
async function member(page:Page){await open(page,'Member directory');await page.getByRole('button',{name:'Open profile for Synthetic Driver',exact:true}).click();await expect(page.getByText('4.5',{exact:false})).toBeVisible();}
test('coordinator sees missing coverage and routed requests with explicit campus and separate tasks',async({page})=>{
 await provider(page);await open(page);await expect(page.getByText('No active campus reviewer',{exact:true})).toBeVisible();await expect(page.getByText('3 requests routed to the coordinator',{exact:true})).toBeVisible();await expect(page.getByRole('button',{name:'Review student applications',exact:true})).toBeVisible();await expect(page.getByRole('button',{name:'Manage campus team',exact:true})).toBeVisible();await expect(page.getByRole('button',{name:'University: Demo University',exact:true})).toBeVisible();
});
test('system portal identifies administrator escalation and groups selectable universities',async({page})=>{
 await provider(page,'system_admin');await open(page);await expect(page.getByText('Universities needing review coverage',{exact:true})).toBeVisible();await expect(page.getByRole('button',{name:'Open Demo University',exact:true})).toBeVisible();await expect(page.getByText('3 requests routed to the system administrator',{exact:true})).toBeVisible();await page.getByRole('button',{name:'University: Demo University',exact:true}).click();await page.getByRole('radio',{name:'Other University',exact:true}).click();await expect(page.getByRole('button',{name:'Campus: Other Campus',exact:true})).toBeVisible();
});
test('member profile shows real rating distribution and confirms one scoped access change on a narrow dark screen',async({page})=>{
 const state=await provider(page);await page.setViewportSize({width:320,height:740});await page.emulateMedia({colorScheme:'dark'});await member(page);await expect(page.getByRole('progressbar',{name:'5 stars',exact:true})).toBeVisible();await expect(page.getByText('Reliable public pickup.',{exact:true})).toBeVisible();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);await page.screenshot({path:'test-results/auth/staff-member-dark.png',fullPage:true});
 await page.getByRole('button',{name:'Manage member access',exact:true}).click();await expect(page.getByRole('button',{name:'Record access change',exact:true})).toBeDisabled();await page.getByLabel('Reason for change',{exact:true}).fill('Synthetic campus restriction reason.');await page.getByRole('checkbox',{name:'I confirm this person, campus and action',exact:true}).check();await page.getByRole('button',{name:'Record access change',exact:true}).click();await expect(page.getByText('Student · suspended',{exact:true})).toBeVisible();expect(state.calls.filter(c=>c.operation==='control')).toHaveLength(1);
});
test('coordinator team assignment cannot select a coordinator or another campus',async({page})=>{
 const state=await provider(page);await open(page,'Campus team');await page.getByRole('button',{name:'Assign a reviewer',exact:true}).click();await page.getByLabel('Confirmed staff account ID',{exact:true}).fill(id(904));await page.getByRole('button',{name:'Staff role: University reviewer',exact:true}).click();await expect(page.getByRole('radio',{name:'Campus coordinator',exact:true})).toHaveCount(0);await page.getByRole('button',{name:'Close selection',exact:true}).click();await page.getByLabel('Reason for change',{exact:true}).fill('Synthetic university reviewer assignment.');await page.getByRole('checkbox',{name:'I confirm this person, campus and action',exact:true}).check();await page.getByRole('button',{name:'Save staff access',exact:true}).click();await expect(page.getByText('Change recorded.',{exact:true})).toBeVisible();expect(state.calls.find(c=>c.operation==='assign')).toMatchObject({role:'university_admin',campusId:id(21),active:true});
});
test('expired member data clears inline and resumes the same profile without an action',async({page})=>{
 const state=await provider(page);state.short=true;await member(page);await expect(page.getByText('Private view paused',{exact:true})).toBeVisible();await expect(page.getByText('Synthetic Driver',{exact:true})).toHaveCount(0);state.short=false;await page.getByRole('button',{name:'Resume operations',exact:true}).click();await expect(page.getByText('Synthetic Driver',{exact:true})).toBeVisible();expect(state.calls.filter(c=>c.operation==='control')).toHaveLength(0);
});
test('an uncertain member write reconciles its actor-bound receipt without automatic replay',async({page})=>{
 const state=await provider(page);state.lost=true;await member(page);await page.getByRole('button',{name:'Manage member access',exact:true}).click();await page.getByLabel('Reason for change',{exact:true}).fill('Synthetic campus restriction reason.');await page.getByRole('checkbox',{name:'I confirm this person, campus and action',exact:true}).check();await page.getByRole('button',{name:'Record access change',exact:true}).click();await page.getByRole('button',{name:'Check action status',exact:true}).click();await expect(page.getByText('Student · suspended',{exact:true})).toBeVisible();expect(state.calls.filter(c=>c.operation==='control')).toHaveLength(1);expect(state.calls.find(c=>c.operation==='resolveMember')!.operationId).toBe(state.operation);await expect(page.getByText('PRIVATE SERVER ERROR',{exact:true})).toHaveCount(0);
});
test('wrong-campus member payload and subsequent access denial clear personal data',async({page})=>{
 const state=await provider(page);state.wrongCampus=true;await open(page,'Member directory');await page.getByRole('button',{name:'Open profile for Synthetic Driver',exact:true}).click();await expect(page.getByText('Private view paused',{exact:true})).toBeVisible();await expect(page.getByText('Reliable public pickup.',{exact:true})).toHaveCount(0);state.denied=true;await page.getByRole('button',{name:'Resume operations',exact:true}).click();await expect(page.getByRole('button',{name:'Confirm staff access',exact:true})).toBeVisible();
});
test('student ride profile has ratings and history but no staff actions',async({page})=>{
 await mockProvider(page,{},async route=>{const name=new URL(route.request().url()).pathname.split('/').at(-1);return route.fulfill({headers:corsHeaders,json:name==='get_my_trip_profile'?{...profile(),id:user.id,canControl:false,canRestore:false}:name==='profiles'?[{full_name:'Synthetic Driver',verification_status:'verified',verification_valid_until:'2099-01-01'}]:[]});});await signIn(page);await page.getByRole('tab',{name:'Account',exact:true}).click();await page.getByRole('button',{name:'My ride profile',exact:true}).click();await expect(page.getByTestId('screen-trip-profile')).toBeVisible();await expect(page.getByRole('progressbar',{name:'5 stars',exact:true})).toBeVisible();await expect(page.getByRole('button',{name:'Manage member access',exact:true})).toHaveCount(0);
});

test('student reaches the coordinator contact directly from Requests when review coverage is missing',async({page})=>{
 await mockProvider(page,{},async route=>{const name=new URL(route.request().url()).pathname.split('/').at(-1);return route.fulfill({headers:corsHeaders,json:name==='get_my_verification_support'?{campusName:'Demo Campus',universityName:'Demo University',handledBy:'coordinator',notices:[],contacts:[{name:'Campus coordination office',role:'coordinator',email:'coord@example.test',phone:'',location:'Student affairs',hours:'Weekdays'}]}:name==='profiles'?[{full_name:'Synthetic Student',verification_status:'pending',verification_valid_until:null}]:[]});});await signIn(page);await page.getByRole('tab',{name:'Requests',exact:true}).click();await page.getByRole('button',{name:'Contact university team',exact:true}).click();await expect(page.getByText('Requests handled by: Campus coordinator',{exact:true})).toBeVisible();await expect(page.getByRole('button',{name:'Email coordinator',exact:true})).toBeVisible();await expect(page.getByRole('button',{name:'Email reviewer',exact:true})).toHaveCount(0);
});
