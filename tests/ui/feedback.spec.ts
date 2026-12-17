import { test,expect,type Page } from '@playwright/test';
import { mockProvider,signIn,corsHeaders } from '../support/auth-provider';
const id=(n:number)=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
test.setTimeout(60000);
async function provider(page:Page){
  const state={canRate:true,denied:false,lost:false,rating:null as null|{operationId:string;score:number;comment:string|null},report:null as null|{id:string;operationId:string;status:string;category:string;details:string;decision:null},calls:[] as {name:string;args:Record<string,unknown>}[]};
  const summary={id:id(41),origin:'Public library',destination:'Campus gate',departureAt:'2026-12-01T07:00:00Z',seatsRemaining:0,contribution:0,driverName:'Synthetic Driver',vehicle:{type:'car',model:'Synthetic Car',color:'White'},pickupPoints:[{id:id(51),label:'Public library entrance',sequence:1}]};
  const result=()=>({bookingId:id(61),rideId:id(41),displayName:'Synthetic Driver',canRate:state.canRate&&!state.rating,canReport:!state.report,rating:state.rating,report:state.report,privateCredential:'PRIVATE'});
  await mockProvider(page,{},async route=>{
    const name=new URL(route.request().url()).pathname.split('/').at(-1)!,reply=(json:unknown,status=200)=>route.fulfill({headers:corsHeaders,json,status});
    if(name==='profiles')return reply([{full_name:'Synthetic Student',verification_status:'verified',verification_valid_until:'2099-01-01T00:00:00Z'}]);if(name==='staff_assignments')return reply([]);
    const args=route.request().postDataJSON();state.calls.push({name,args});
    if(name==='list_my_trips')return reply(args.p_history?[{rideId:id(41),bookingId:id(61),role:'passenger',origin:summary.origin,destination:summary.destination,departureAt:summary.departureAt,rideStatus:'completed',bookingStatus:'completed',seatsRemaining:0,contribution:0}]:[]);
    if(name==='get_ride')return reply({...summary,role:'passenger',status:'completed',seatsTotal:1,startedAt:'2026-12-01T07:00:00Z',completedAt:'2026-12-01T08:00:00Z',bookings:[{id:id(61),status:'completed',pickupId:id(51),agreedContribution:0,displayName:'Synthetic Driver'}]});
    if(name==='get_ride_map')return reply({rideId:id(41),points:[{id:id(51),label:'Public library entrance',sequence:1,latitude:null,longitude:null}]});
    if(state.denied)return reply({code:'42501',message:'PRIVATE'},403);
    if(name==='get_trip_feedback')return reply(result());
    if(name==='submit_rating')state.rating={operationId:args.p_operation_id,score:args.p_score,comment:args.p_comment};
    else if(name==='submit_report')state.report={id:id(80),operationId:args.p_operation_id,status:'open',category:args.p_category,details:args.p_details,decision:null};
    else throw Error('Unexpected feedback request: '+name);
    return state.lost?reply({code:'XX000',message:'PRIVATE'},503):reply(result());
  });return state;
}
async function open(page:Page){await signIn(page);await page.getByRole('button',{name:'My trips',exact:true}).click();await page.getByRole('button',{name:'History',exact:true}).click();
  await page.getByRole('button',{name:'Open trip from Public library',exact:true}).click();await page.getByRole('button',{name:'Trip feedback',exact:true}).click();await expect(page.getByTestId('screen-feedback')).toBeVisible();}
test('completed-trip stars use 48px targets on a narrow phone and cannot submit twice',async({page})=>{
  const p=await provider(page);await page.setViewportSize({width:320,height:740});await open(page);await page.getByRole('button',{name:'Rate this trip',exact:true}).click();
  for(const label of ['1 star','2 stars','3 stars','4 stars','5 stars']){const box=await page.getByRole('button',{name:label,exact:true}).boundingBox();expect(box!.width).toBeGreaterThanOrEqual(48);expect(box!.height).toBeGreaterThanOrEqual(48);expect(box!.x+box!.width).toBeLessThanOrEqual(320);}
  await expect(page.getByRole('button',{name:'Submit rating',exact:true})).toBeDisabled();await page.getByRole('button',{name:'5 stars',exact:true}).click();await page.getByLabel('Comment (optional)',{exact:true}).fill('Synthetic comfortable trip.');await page.getByRole('button',{name:'Submit rating',exact:true}).click();
  await expect(page.getByText('Your rating · 5/5',{exact:true})).toBeVisible();expect(p.calls.filter(c=>c.name==='submit_rating')).toHaveLength(1);await expect(page.getByRole('button',{name:'Rate this trip',exact:true})).toHaveCount(0);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);await expect(page.getByText('PRIVATE',{exact:true})).toHaveCount(0);
});
test('reporting remains available without rating eligibility and sends only the chosen private case fields',async({page})=>{
  const p=await provider(page);p.canRate=false;await open(page);await expect(page.getByRole('button',{name:'Rate this trip',exact:true})).toHaveCount(0);
  await page.getByRole('button',{name:'Report a concern',exact:true}).click();await page.getByRole('radio',{name:'Harassment',exact:true}).click();await page.getByLabel('Describe your concern',{exact:true}).fill('Synthetic concern for university review.');
  await page.getByRole('button',{name:'Submit private report',exact:true}).click();await expect(page.getByText('Report submitted',{exact:true})).toBeVisible();
  const submitted=p.calls.find(c=>c.name==='submit_report')!;expect(Object.keys(submitted.args).sort()).toEqual(['p_booking_id','p_category','p_details','p_operation_id']);expect(submitted.args.p_category).toBe('harassment');
});
test('an uncertain committed rating is reconciled by its exact reference without automatic write replay',async({page})=>{
  const p=await provider(page);p.lost=true;await open(page);await page.getByRole('button',{name:'Rate this trip',exact:true}).click();await page.getByRole('button',{name:'4 stars',exact:true}).click();await page.getByRole('button',{name:'Submit rating',exact:true}).click();
  await expect(page.getByRole('button',{name:'Check feedback status',exact:true})).toBeVisible();await page.getByRole('button',{name:'Check feedback status',exact:true}).click();
  await expect(page.getByText('Your rating · 4/5',{exact:true})).toBeVisible();await expect(page.getByRole('button',{name:'Retry the same feedback',exact:true})).toHaveCount(0);expect(p.calls.filter(c=>c.name==='submit_rating')).toHaveLength(1);
});
test('a fresh denial removes private report content and preserves navigation',async({page})=>{
  const p=await provider(page);await open(page);await page.getByRole('button',{name:'Report a concern',exact:true}).click();await page.getByLabel('Describe your concern',{exact:true}).fill('Synthetic private unfinished concern.');
  p.denied=true;await page.evaluate(()=>{Object.defineProperty(document,'visibilityState',{configurable:true,value:'hidden'});document.dispatchEvent(new Event('visibilitychange'));Object.defineProperty(document,'visibilityState',{configurable:true,value:'visible'});document.dispatchEvent(new Event('visibilitychange'));});
  await expect(page.getByRole('button',{name:'Refresh feedback',exact:true})).toBeVisible();await expect(page.getByLabel('Describe your concern',{exact:true})).toHaveCount(0);await expect(page.getByRole('button',{name:'Go back',exact:true})).toBeVisible();await expect(page.getByText('PRIVATE',{exact:true})).toHaveCount(0);
});
