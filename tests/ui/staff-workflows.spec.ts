import {test,expect,type Page} from '@playwright/test';
import {staffProvider} from '../support/staff-provider';
import {corsHeaders,signIn,user,mockProvider} from '../support/auth-provider';
const id=(n:number)=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
test.setTimeout(60000);
async function provider(page:Page,role:'university_admin'|'coordinator'|'system_admin'='university_admin'){
  await staffProvider(page,{verified:true,role});
  const state={denied:false,shortLease:false,lost:false,reviewed:false,operation:'',assigned:false,calls:[] as Record<string,unknown>[]};
  await page.route('https://sathchalo-browser-test.supabase.co/functions/v1/staff-workflows',async route=>{
    if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers:corsHeaders});
    const input=route.request().postDataJSON();state.calls.push(input);expect(input).not.toHaveProperty('actorId');expect(input).not.toHaveProperty('mfaVerified');
    const reply=(result:unknown)=>route.fulfill({headers:{...corsHeaders,date:new Date().toUTCString(),'access-control-expose-headers':'date'},json:{result,expiresAt:new Date(Date.now()+(state.shortLease&&input.operation==='report'?2500:60000)).toISOString()}});
    if(state.denied)return route.fulfill({status:403,headers:corsHeaders,json:{error:'PRIVATE PROVIDER ERROR'}});
    switch(input.operation){
      case 'campuses':return reply(input.role===role||role==='system_admin'?[{id:id(21),universityId:id(11),name:'Demo Campus',universityName:'Demo University'}]:[]);
      case 'reports':return reply(state.reviewed?[]:[{id:id(81),category:'unsafe_driving',createdAt:'2026-12-13T09:00:00Z'}]);
      case 'report':return reply({id:id(81),category:'unsafe_driving',details:'Synthetic private driving concern.',status:state.reviewed?'resolved':'open',createdAt:'2026-12-13T09:00:00Z',reporter:'Synthetic Student',counterpart:'Synthetic Driver',decision:null,messages:[{role:'Reporter',body:'Synthetic booking context.',createdAt:'2026-12-13T08:00:00Z'}]});
      case 'reviewReport':state.reviewed=true;state.operation=input.operationId;return state.lost?route.fulfill({status:503,headers:corsHeaders,json:{error:'PRIVATE PROVIDER ERROR'}}):reply({reportId:id(81),status:'resolved'});
      case 'appeals':return reply([{id:id(82),action:'suspend',reason:'Synthetic prior restriction reason.',details:'Synthetic private appeal statement.',createdAt:'2026-12-13T09:00:00Z'}]);
      case 'reviewAppeal':return reply({id:input.appealId,status:input.accept?'accepted':'denied'});
      case 'dashboard':return reply({activeRides:2,completedRides:4,cancelledRides:1,studentQueue:1,driverQueue:0,demand:[],minimumStudents:5,windowDays:30});
      case 'system':return reply({assignments:state.assigned?[{id:id(84),userId:id(903),role:'coordinator',campusId:id(21),active:true,expiresAt:new Date(Date.now()+86400000).toISOString()}]:[],audit:[{id:id(85),actorId:user.id,action:'staff.assignment_changed',targetType:'staff_assignment',targetId:id(84),reason:'Synthetic audit reason.',createdAt:'2026-12-13T09:00:00Z'}]});
      case 'assign':state.assigned=true;return reply({id:id(84),active:input.active});
      case 'resolve':return reply(state.operation?{found:true,operationId:input.operationId,kind:input.kind,id:id(81),status:'resolved',active:null}:{found:false});
      default:throw Error('Unexpected workspace operation.');
    }
  });return state;
}
async function open(page:Page,label='Reports & appeals'){
  await signIn(page);await page.getByRole('button',{name:'Staff workspace',exact:true}).click();await page.getByLabel('Authenticator code',{exact:true}).fill('123456');await page.getByRole('button',{name:'Verify & enter workspace',exact:true}).click();
  await page.getByRole('button',{name:label,exact:true}).click();await expect(page.getByTestId('screen-staff-workflows')).toBeVisible();
}
test('campus moderator reviews bounded messages and explicitly confirms one audited decision',async({page})=>{
  const state=await provider(page);await open(page);await page.getByRole('button',{name:'Review report',exact:true}).click();await expect(page.getByText('Synthetic private driving concern.',{exact:true})).toBeVisible();
  await expect(page.getByText('Synthetic booking context.',{exact:true})).toHaveCount(0);await page.getByRole('button',{name:'Show booking messages',exact:true}).click();await expect(page.getByText('Synthetic booking context.',{exact:true})).toBeVisible();
  await expect(page.getByRole('button',{name:'Record report decision',exact:true})).toBeDisabled();await page.getByLabel('Decision reason',{exact:true}).fill('Synthetic campus warning reason.');await page.getByRole('checkbox',{name:'I confirm the account, scope and decision',exact:true}).check();
  await page.getByRole('button',{name:'Record report decision',exact:true}).click();await expect(page.getByText('The action is recorded. Refresh to continue.',{exact:true})).toBeVisible();expect(state.calls.filter(c=>c.operation==='reviewReport')).toHaveLength(1);
});
test('private preview expiry keeps the selected case and decision without replacing the screen',async({page})=>{
  const state=await provider(page);state.shortLease=true;await open(page);await page.getByRole('button',{name:'Review report',exact:true}).click();
  await page.getByRole('button',{name:'Report decision: Send a warning',exact:true}).click();await page.getByRole('radio',{name:'Restrict account access',exact:true}).click();await page.getByLabel('Decision reason',{exact:true}).fill('Synthetic private draft reason.');
  await expect(page.getByText('Private view paused',{exact:true})).toBeVisible();await expect(page.getByText('Review report',{exact:true})).toBeVisible();await expect(page.getByText('Synthetic private driving concern.',{exact:true})).toHaveCount(0);
  state.shortLease=false;await page.getByRole('button',{name:'Resume workspace',exact:true}).click();await expect(page.getByRole('button',{name:'Report decision: Restrict account access',exact:true})).toBeVisible();await expect(page.getByLabel('Decision reason',{exact:true})).toHaveValue('');expect(state.calls.filter(c=>c.operation==='reviewReport')).toHaveLength(0);
});
test('an uncertain decision resolves the exact operation without automatic replay',async({page})=>{
  const state=await provider(page);state.lost=true;await open(page);await page.getByRole('button',{name:'Review report',exact:true}).click();await page.getByLabel('Decision reason',{exact:true}).fill('Synthetic campus warning reason.');await page.getByRole('checkbox',{name:'I confirm the account, scope and decision',exact:true}).check();await page.getByRole('button',{name:'Record report decision',exact:true}).click();
  await page.getByRole('button',{name:'Check last action',exact:true}).click();await expect(page.getByText('The last action is recorded. Refresh to continue.',{exact:true})).toBeVisible();expect(state.calls.filter(c=>c.operation==='reviewReport')).toHaveLength(1);expect(state.calls.find(c=>c.operation==='resolve')!.operationId).toBe(state.operation);
});
test('revocation clears case content while keeping an inline access recovery action',async({page})=>{
  const state=await provider(page);await open(page);await page.getByRole('button',{name:'Review report',exact:true}).click();await expect(page.getByText('Synthetic private driving concern.',{exact:true})).toBeVisible();state.denied=true;await page.getByRole('button',{name:'Refresh workspace',exact:true}).click();
  await expect(page.getByRole('button',{name:'Confirm staff access',exact:true})).toBeVisible();await expect(page.getByText('Synthetic private driving concern.',{exact:true})).toHaveCount(0);await expect(page.getByText('PRIVATE PROVIDER ERROR',{exact:true})).toHaveCount(0);await expect(page.getByTestId('screen-staff-workflows')).toBeVisible();
});
test('coordinator has aggregate-only navigation and a readable narrow dashboard',async({page})=>{
  await provider(page,'coordinator');await page.setViewportSize({width:320,height:740});await open(page,'Campus overview');await expect(page.getByText('Active rides',{exact:true})).toBeVisible();await expect(page.getByText('No groups have enough students yet.',{exact:true})).toBeVisible();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);await expect(page.getByRole('button',{name:'Review report',exact:true})).toHaveCount(0);
});
test('system administrator assigns only campus staff with a reason and explicit scope confirmation',async({page})=>{
  const state=await provider(page,'system_admin');await open(page,'Staff & activity');await expect(page.getByText('Synthetic audit reason.',{exact:true})).toBeVisible();await page.getByRole('button',{name:'Assign campus staff',exact:true}).click();await page.getByLabel('Staff account ID',{exact:true}).fill(id(903));await page.getByLabel('Decision reason',{exact:true}).fill('Synthetic campus coordinator provisioning.');
  await page.getByRole('button',{name:'Open calendar for Expiry (DD/MM/YYYY)',exact:true}).click();const calendar=page.getByRole('dialog',{name:'Calendar for Expiry (DD/MM/YYYY)',exact:true});
  const last=new Date(Date.now()+89*86400000+5*3600000),year=last.getUTCFullYear(),month=last.toLocaleString('en-GB',{month:'short',timeZone:'UTC'}),day=last.getUTCDate();
  await calendar.getByRole('button',{name:'Choose month and year',exact:true}).click();await calendar.getByRole('button',{name:'Choose year',exact:true}).click();await expect(calendar.getByRole('button',{name:'2099',exact:true})).toHaveCount(0);await calendar.getByRole('button',{name:String(year),exact:true}).click();await calendar.getByRole('button',{name:month,exact:true}).click();await expect(calendar.getByRole('button',{name:'Next month',exact:true})).toBeDisabled();
  const dayName=new Date(Date.UTC(year,last.getUTCMonth(),day)).toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});await calendar.getByRole('button',{name:dayName,exact:true}).click();await calendar.getByRole('button',{name:'Select date',exact:true}).click();
  await expect(page.getByRole('button',{name:'Apply staff assignment',exact:true})).toBeDisabled();await page.getByRole('checkbox',{name:'I confirm the account, scope and decision',exact:true}).check();await page.getByRole('button',{name:'Apply staff assignment',exact:true}).click();await expect(page.getByText('The action is recorded. Refresh to continue.',{exact:true})).toBeVisible();
  const input=state.calls.find(c=>c.operation==='assign')!;expect(input.role).toBe('coordinator');expect(input.userId).toBe(id(903));expect(input.campusId).toBe(id(21));expect(state.calls.filter(c=>c.operation==='assign')).toHaveLength(1);
});
test('a restricted student can submit and reconcile a private appeal from Account without approval barriers',async({page})=>{
  const state={operation:'',writes:0};await mockProvider(page,{},async route=>{
    const name=new URL(route.request().url()).pathname.split('/').at(-1)!,reply=(json:unknown,status=200)=>route.fulfill({headers:corsHeaders,json,status});
    if(name==='profiles')return reply([{full_name:'Synthetic Student',verification_status:'suspended',verification_valid_until:'2099-01-01T00:00:00Z'}]);if(name==='staff_assignments')return reply([]);
    if(name==='get_my_moderation')return reply([{id:id(81),action:'suspend',reason:'Synthetic account review reason.',createdAt:'2026-12-13T09:00:00Z',canAppeal:!state.operation,appealStatus:state.operation?'open':null,appealDecision:null,appealOperationId:state.operation||null}]);
    if(name==='submit_moderation_appeal'){state.writes++;state.operation=route.request().postDataJSON().p_operation;return reply({error:'PRIVATE'},503);}throw Error('Unexpected notice request.');
  });await signIn(page);await page.getByRole('tab',{name:'Account',exact:true}).click();await page.getByRole('button',{name:'Account notices',exact:true}).click();await page.getByRole('button',{name:'Request a review',exact:true}).click();await page.getByLabel('Your appeal',{exact:true}).fill('Synthetic private appeal statement.');await page.getByRole('button',{name:'Submit private appeal',exact:true}).click();await page.getByRole('button',{name:'Check appeal status',exact:true}).click();await expect(page.getByText('Appeal submitted',{exact:true})).toBeVisible();expect(state.writes).toBe(1);await expect(page.getByText('PRIVATE',{exact:true})).toHaveCount(0);
});
