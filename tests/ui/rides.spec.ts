import { expect,test,type Page } from '@playwright/test';
import { corsHeaders,mockProvider,signIn } from '../support/auth-provider';
test.setTimeout(60000);
const rideId='00000000-0000-4000-8000-000000000041',vehicleId='00000000-0000-4000-8000-000000000031',pickupId='00000000-0000-4000-8000-000000000051',bookingId='00000000-0000-4000-8000-000000000061';
type SharedFixture={revision:number;mode:'fastest'|'shortest';ready:boolean};
async function provider(page:Page,role:'driver'|'visitor'='visitor',canonical:SharedFixture={revision:1,mode:'fastest',ready:true}){
  const state={role:role as 'driver'|'visitor'|'passenger',status:'open',bookingStatus:role==='driver'?'pending':'',remaining:1,lost:false,denied:false,recommendationsUnavailable:false,mapsMissing:false,mapPins:false,empty:false,eligible:true,operation:'',livePoint:null as {latitude:number;longitude:number}|null,liveSharing:false,liveAt:null as string|null,routePlan:null as unknown,calls:[] as {name:string;args:Record<string,unknown>}[]};
  let summary={id:rideId,origin:'Public library',destination:'Demo campus gate',departureAt:'2090-01-02T06:00:00.000Z',seatsRemaining:1,contribution:125.5,
    driverName:'Demo Driver',vehicle:{type:'car',model:'Demo Car',color:'White'},pickupPoints:[{id:pickupId,label:'Public library entrance',sequence:1}]};
  await mockProvider(page,{},async route=>{
    const url=new URL(route.request().url()),name=url.pathname.split('/').at(-1)!;const reply=(json:unknown,status=200)=>route.fulfill({headers:corsHeaders,json,status});
    if(name==='profiles')return reply([{full_name:'Demo Student',verification_status:'verified',verification_valid_until:'2099-01-01T00:00:00Z'}]);
    if(name==='staff_assignments')return reply([]);
    if(name==='vehicles')return reply(state.eligible?[{id:vehicleId,vehicle_type:'car',model:'Demo Car',color:'White',passenger_capacity:2}]:[]);
    const args=route.request().postDataJSON() as Record<string,unknown>;state.calls.push({name,args});
    if(state.denied)return reply({code:'42501',message:'PRIVATE SQL DETAIL'},403);
    if(name==='map-services'){
      if(args.action==='search')return reply([{latitude:31.5,longitude:74.3,label:'Mapped station'},{latitude:31.6,longitude:74.4,label:'Mapped campus'}]);
      if(args.action==='reverse')return reply([{...(args.point as object),label:'Mapped public landmark ' + JSON.stringify(args.point)}]);
      const points=args.points as {latitude:number;longitude:number}[];return reply({points:[points[0],{latitude:31.55,longitude:74.38},points.at(-1)],distanceKm:args.mode==='shortest'?12:14,durationSeconds:args.mode==='shortest'?1000:900,mode:args.mode,provider:'openrouteservice'});
    }
    if(name==='get_trip_route'||name==='shared-trip-route'||name==='select_trip_route'){
      if(state.status!=='in_progress')return reply({code:'42501',message:'PRIVATE SQL DETAIL'},403);
      if(name==='select_trip_route'){if(state.role!=='driver')return reply({code:'42501',message:'PRIVATE SQL DETAIL'},403);if(args.p_revision!==canonical.revision)return reply({code:'40001',message:'PRIVATE SQL DETAIL'},409);canonical.mode=args.p_mode as 'fastest'|'shortest';canonical.revision++;}
      if(name==='shared-trip-route')canonical.ready=true;if(!canonical.ready)return reply(null);
      const points=[{latitude:31.5,longitude:74.3},{latitude:31.55,longitude:74.38},{latitude:31.6,longitude:74.4}],road=(mode:'fastest'|'shortest')=>({points,distanceKm:mode==='fastest'?14:12,durationSeconds:mode==='fastest'?900:1000,mode,provider:'openrouteservice'});
      return reply({rideId,role:state.role==='driver'?'driver':'passenger',revision:canonical.revision,mode:canonical.mode,fastest:road('fastest'),shortest:road('shortest'),waypoints:[points[0],points[2]],origin:'Public library',destination:'Demo campus gate',serverTime:new Date().toISOString(),expiresAt:new Date(Date.now()+3600000).toISOString()});
    }
    if(name==='get_my_driver_eligibility')return reply(true);
    if(name==='recommend_rides_with_feedback'||name==='search_filtered_rides')return state.recommendationsUnavailable?reply({code:'PGRST202',message:'PRIVATE SQL DETAIL'},404):reply(state.empty?[]:[{...summary,match:{version:'waypoints-v2',score:95,route:1,time:1,budget:1,rating:.5,ratingBasis:'neutral_unavailable',routeBasis:'waypoint_words',waypointDistanceKm:null,reasons:['pickup_words_match','departure_fits','within_budget','neutral_rating']}}]);
    if(name==='search_rides')return reply(state.empty?[]:[{...summary,seatsRemaining:state.remaining}]);
    if(name==='get_ride_map'||name==='get_discovery_map'){const data={rideId,routePlan:state.routePlan,points:[{id:pickupId,label:'Public library entrance',sequence:1,latitude:state.mapPins?31.5:null,longitude:state.mapPins?74.3:null}]};return reply(name==='get_ride_map'?data:state.mapsMissing?[]:[data]);}
    if(name==='get_trip_locations')return reply({rideId,status:state.status==='in_progress'?'in_progress':'open',role:state.role==='driver'?'driver':'passenger',serverTime:new Date().toISOString(),participants:[{key:'driver',name:'Demo Driver',role:'driver',mine:state.role==='driver',point:state.livePoint,updatedAt:state.liveAt,expiresAt:state.liveAt?new Date(Date.parse(state.liveAt)+60000).toISOString():null},{key:'passenger:'+bookingId,name:'Demo Passenger',role:'passenger',mine:state.role!=='driver',point:null,updatedAt:null,expiresAt:null}]});
    if(name==='begin_trip_location'){state.liveSharing=true;return reply(true);}
    if(name==='stop_trip_location'){state.liveSharing=false;state.livePoint=null;state.liveAt=null;return reply(true);}
    if(name==='update_trip_location'){state.livePoint={latitude:Number(args.p_latitude),longitude:Number(args.p_longitude)};state.liveAt=new Date().toISOString();return reply(true);}
    if(name==='get_ride')return reply({...summary,seatsRemaining:state.remaining,seatsTotal:1,role:state.role,status:state.status,
      startedAt:state.status==='in_progress'||state.status==='completed'?'2090-01-02T06:00:00Z':null,completedAt:state.status==='completed'?'2090-01-02T07:00:00Z':null,
      bookings:state.bookingStatus?[{id:bookingId,status:state.bookingStatus,pickupId,agreedContribution:125.5,displayName:state.role==='driver'?'Demo Passenger':'Student'}]:[]});
    if(name==='list_my_trips'){
      const history=!['pending','confirmed',''].includes(state.bookingStatus)||['completed','cancelled'].includes(state.status);
      return reply(Boolean(args.p_history)!==history||state.empty?[]:[{rideId,bookingId:state.role==='driver'?null:bookingId,role:state.role==='driver'?'driver':'passenger',origin:summary.origin,destination:summary.destination,
        departureAt:summary.departureAt,rideStatus:state.status,bookingStatus:state.role==='driver'?null:state.bookingStatus||'pending',seatsRemaining:state.remaining,contribution:125.5}]);
    }
    if(name==='resolve_ride_operation')return reply(state.operation?{operationId:args.p_operation_id,kind:args.p_kind,rideId,status:state.bookingStatus,bookingId}:null);
    state.operation=String(args.p_operation_id);expect(state.operation).toMatch(/^[0-9a-f-]{36}$/);
    if(name==='publish_ride'||name==='publish_mapped_ride'){
      summary={...summary,origin:String(args.p_origin),destination:String(args.p_destination),departureAt:String(args.p_departure_at)};state.routePlan=args.p_route_plan??null;state.role='driver';state.bookingStatus='';return reply(rideId);
    }
    if(name==='request_booking'){expect(args.p_pickup_id).toBe(pickupId);state.role='passenger';state.bookingStatus='pending';if(state.lost)return reply({code:'XX000',message:'PRIVATE SQL DETAIL'},503);}
    else if(name==='accept_booking'){state.bookingStatus='confirmed';state.remaining=0;}
    else if(name==='reject_booking')state.bookingStatus='rejected';
    else if(name==='cancel_booking'){state.bookingStatus='cancelled';state.remaining=1;}
    else if(name==='start_ride')state.status='in_progress';
    else if(name==='complete_ride'){state.status='completed';state.bookingStatus='completed';}
    else if(name==='cancel_ride'){state.status='cancelled';state.bookingStatus='cancelled';state.remaining=1;}
    else throw Error(`Unexpected RPC ${name}`);
    return reply({operationId:args.p_operation_id,rideId,...(name.endsWith('_booking')?{bookingId,status:state.bookingStatus}:{status:state.status})});
  });
  await page.route('https://tiles.openfreemap.org/**',route=>route.fulfill({headers:corsHeaders,json:{version:8,sources:{},layers:[{id:'background',type:'background',paint:{'background-color':'#E3F4ED'}}]}}));
  return state;
}
async function openRide(page:Page){await page.getByRole('button',{name:'Find a ride',exact:true}).click();await page.getByRole('button',{name:'Show available rides',exact:true}).click();await page.getByRole('button',{name:'View ride from Public library',exact:true}).click();await expect(page.getByText('Demo Driver',{exact:true})).toBeVisible({timeout:30000});}
async function acknowledge(page:Page){await page.getByRole('checkbox').check();}

test('started trips share one driver-controlled route across two views and passengers stay read-only',async({page,browser})=>{
 test.setTimeout(120000); // Two complete actor journeys, each retaining the app's normal deadlines.
 const canonical:SharedFixture={revision:1,mode:'fastest',ready:true};const driver=await provider(page,'driver',canonical);driver.status='in_progress';driver.bookingStatus='confirmed';driver.livePoint={latitude:31.5,longitude:74.3};driver.liveAt=new Date().toISOString();
 await signIn(page);await page.getByRole('button',{name:'My trips',exact:true}).click();await page.getByRole('button',{name:'Open trip from Public library',exact:true}).click();await expect(page.getByTestId('screen-live-trip-map')).toBeVisible();await expect(page.getByText(/14.0 km left/)).toBeVisible();
 // Separate actor sessions must not share browser storage or tab visibility state.
 const otherContext=await browser.newContext({viewport:page.viewportSize()??{width:393,height:852}});try{
 const other=await otherContext.newPage();const passenger=await provider(other,'visitor',canonical);passenger.role='passenger';passenger.status='in_progress';passenger.bookingStatus='confirmed';passenger.livePoint={latitude:31.5,longitude:74.3};passenger.liveAt=new Date().toISOString();
 await signIn(other);await other.getByRole('button',{name:'My trips',exact:true}).click();await other.getByRole('button',{name:'Open trip from Public library',exact:true}).click();await expect(other.getByTestId('screen-live-trip-map')).toBeVisible();await expect(other.getByText(/14.0 km left/)).toBeVisible();await expect(other.getByRole('button',{name:'Route options',exact:true})).toHaveCount(0);
 await page.getByRole('button',{name:'Route options',exact:true}).click();await page.getByRole('radio',{name:'Use alternative route',exact:true}).click();await expect(page.getByText(/12.0 km left/)).toBeVisible();
 await other.getByRole('button',{name:'Refresh locations',exact:true}).click();await expect(other.getByText(/12.0 km left/)).toBeVisible();expect(canonical.revision).toBe(2);expect(passenger.calls.filter(c=>c.name==='select_trip_route')).toHaveLength(0);expect(driver.calls.filter(c=>c.name==='select_trip_route')).toHaveLength(1);await expect(other.getByRole('button',{name:/^(Fastest|Shortest|Route options)$/})).toHaveCount(0);
 await page.screenshot({path:'test-results/auth/shared-driver-route.png'});await other.screenshot({path:'test-results/auth/shared-passenger-route.png'});
 }finally{await otherContext.close();}
});

test('active trip initializes its common route once without sending private GPS to the directions request',async({page})=>{
 const canonical:SharedFixture={revision:1,mode:'fastest',ready:false},state=await provider(page,'driver',canonical);state.status='in_progress';state.bookingStatus='confirmed';await signIn(page);await page.getByRole('button',{name:'My trips',exact:true}).click();await page.getByRole('button',{name:'Open trip from Public library',exact:true}).click();await expect(page.getByText('Driver location is paused.',{exact:true})).toBeVisible();
 expect(state.calls.filter(c=>c.name==='shared-trip-route')).toHaveLength(1);expect(state.calls.find(c=>c.name==='shared-trip-route')?.args).toEqual({rideId});await page.getByRole('button',{name:'Refresh locations',exact:true}).click();await expect(page.getByTestId('shared-trip-route')).toBeVisible();expect(state.calls.filter(c=>c.name==='shared-trip-route')).toHaveLength(1);
});

test('ride calendar selects leap day, commits only on confirmation and preserves typed entry on cancel',async({page})=>{
 await provider(page);await signIn(page);await page.getByRole('button',{name:'Find a ride',exact:true}).click();
 const field=page.getByLabel('Date (DD/MM/YYYY)',{exact:true});await field.fill('28/02/2028');
 await page.getByRole('button',{name:'Open calendar for Date (DD/MM/YYYY)',exact:true}).click();const dialog=page.getByRole('dialog',{name:'Calendar for Date (DD/MM/YYYY)',exact:true});
 await dialog.getByRole('button',{name:'Tuesday, 29 February 2028',exact:true}).click();await expect(field).toHaveValue('28/02/2028');await dialog.getByRole('button',{name:'Close calendar',exact:true}).click();await expect(field).toHaveValue('28/02/2028');
 await page.getByRole('button',{name:'Open calendar for Date (DD/MM/YYYY)',exact:true}).click();await dialog.getByRole('button',{name:'Tuesday, 29 February 2028',exact:true}).click();await dialog.getByRole('button',{name:'Select date',exact:true}).click();await expect(field).toHaveValue('29/02/2028');await expect(dialog).toHaveCount(0);
});

test('calendar jumps month and year without typing and keeps a full-sized day grid',async({page})=>{
 await provider(page);await signIn(page);await page.getByRole('button',{name:'Find a ride',exact:true}).click();
 await page.getByRole('button',{name:'Open calendar for Date (DD/MM/YYYY)',exact:true}).click();const dialog=page.getByRole('dialog',{name:'Calendar for Date (DD/MM/YYYY)',exact:true});
 await dialog.getByRole('button',{name:'Choose month and year',exact:true}).click();await dialog.getByRole('button',{name:'Choose year',exact:true}).click();await dialog.getByRole('button',{name:'2090',exact:true}).click();await dialog.getByRole('button',{name:'Jun',exact:true}).click();
 const day=dialog.getByRole('button',{name:/, 30 June 2090$/});const box=await day.boundingBox();expect(box!.width).toBeGreaterThanOrEqual(48);expect(box!.height).toBeGreaterThanOrEqual(48);await day.click();await page.screenshot({path:'test-results/auth/date-calendar-grid.png'});
 await dialog.getByRole('button',{name:'Select date',exact:true}).click();await expect(page.getByLabel('Date (DD/MM/YYYY)',{exact:true})).toHaveValue('30/06/2090');
});

test('narrow dark calendar keeps touch targets and closes on background without changing the date',async({page})=>{
 await page.setViewportSize({width:320,height:640});await page.addInitScript(()=>localStorage.setItem('sathchalo-appearance-v1','dark'));await provider(page);await signIn(page);await page.getByRole('button',{name:'Find a ride',exact:true}).click();
 const field=page.getByLabel('Date (DD/MM/YYYY)',{exact:true});await field.fill('28/02/2028');await page.getByRole('button',{name:'Open calendar for Date (DD/MM/YYYY)',exact:true}).click();const dialog=page.getByRole('dialog',{name:'Calendar for Date (DD/MM/YYYY)',exact:true});
 const day=dialog.getByRole('button',{name:'Tuesday, 29 February 2028',exact:true});await day.scrollIntoViewIfNeeded();const box=await day.boundingBox();expect(box!.width).toBeGreaterThanOrEqual(48);expect(box!.height).toBeGreaterThanOrEqual(48);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);await expect(dialog).toHaveCSS('background-color','rgb(16, 28, 23)');await expect(dialog.getByRole('button',{name:'Choose month and year',exact:true})).toBeInViewport();await day.click();await page.screenshot({path:'test-results/auth/date-calendar-narrow-dark.png'});
 await page.evaluate(()=>{Object.defineProperty(document,'visibilityState',{configurable:true,value:'hidden'});document.dispatchEvent(new Event('visibilitychange'));});await expect(dialog).toHaveCount(0);await expect(field).toHaveValue('28/02/2028');
});

test('late reverse naming cannot overwrite a newer searched selection',async({page})=>{
 await provider(page,'driver');let release!:()=>void, observed!:()=>void;
 const held=new Promise<void>(resolve=>{release=resolve;}), seen=new Promise<void>(resolve=>{observed=resolve;});
 await page.route('https://sathchalo-browser-test.supabase.co/functions/v1/map-services',async route=>{
  const args=route.request().postDataJSON();if(args.action!=='reverse')return route.fallback();observed();await held;await route.fulfill({headers:corsHeaders,json:[{...args.point,label:'Old lookup result'}]}).catch(()=>{});
 });
 await signIn(page);await page.getByRole('button',{name:'Offer a ride',exact:true}).click();await page.getByRole('button',{name:'Choose start on map',exact:true}).click();
 const canvas=page.getByTestId('screen-public-pin').locator('canvas');await expect(canvas).toBeVisible();await canvas.click({position:{x:120,y:150}});await seen;
 await page.getByLabel('Search a place',{exact:true}).fill('New station');release();await page.getByRole('button',{name:'Mapped station',exact:true}).click();
 await page.getByRole('button',{name:'Use this location',exact:true}).click();await expect(page.getByLabel('From (public area)',{exact:true})).toHaveValue('Mapped station');await expect(page.getByText('Old lookup result',{exact:true})).toHaveCount(0);
});

test('backgrounding before debounce prevents a deferred place request',async({page})=>{
 const state=await provider(page);await signIn(page);await page.getByRole('button',{name:'Find a ride',exact:true}).click();await page.clock.install();
 await page.getByLabel('Going to',{exact:true}).fill('Public campus');
 await page.evaluate(()=>{Object.defineProperty(document,'visibilityState',{configurable:true,value:'hidden'});document.dispatchEvent(new Event('visibilitychange'));});
 await page.clock.fastForward(1500);expect(state.calls.filter(c=>c.name==='map-services')).toHaveLength(0);
});

test('search selections pair pins and names, automatically compare roads and reuse routes after a preference switch',async({page})=>{
 const state=await provider(page,'driver');await signIn(page);await page.getByRole('button',{name:'Offer a ride',exact:true}).click();
 await page.getByLabel('From (public area)',{exact:true}).fill('Station');await page.getByRole('button',{name:'Mapped station',exact:true}).click();
 await page.getByLabel('To (public destination)',{exact:true}).fill('Campus');await page.getByRole('button',{name:'Mapped campus',exact:true}).click();
 await expect(page.getByText('Driving estimate · no live traffic.',{exact:true})).toBeVisible();await page.getByRole('button',{name:'Route options',exact:true}).click();await expect(page.getByRole('radio',{name:'Use alternative route',exact:true})).toContainText('12.0 km');await page.getByRole('button',{name:'Close route options',exact:true}).click();
 const routeCount=()=>state.calls.filter(c=>c.name==='map-services'&&c.args.action==='route').length;expect(routeCount()).toBe(2);
 await page.getByRole('button',{name:'Route options',exact:true}).click();await page.getByRole('radio',{name:'Use alternative route',exact:true}).click();await expect(page.getByText('Driving estimate · no live traffic.',{exact:true})).toBeVisible();expect(routeCount()).toBe(2);
 await expect(page.getByLabel('From (public area)',{exact:true})).toHaveValue('Mapped station');await expect(page.getByLabel('To (public destination)',{exact:true})).toHaveValue('Mapped campus');
 await page.getByLabel('From (public area)',{exact:true}).fill('Different name');await expect(page.getByText('Driving estimate · no live traffic.',{exact:true})).toHaveCount(0);
});

test('mapped ride search uses authorized public endpoints rather than provider display-name substring matching',async({page})=>{
 const state=await provider(page);state.mapPins=true;state.routePlan={origin:{latitude:31.5,longitude:74.3},destination:{latitude:31.6,longitude:74.4},mode:'fastest'};
 await signIn(page);await page.getByRole('button',{name:'Find a ride',exact:true}).click();
 await page.getByLabel('Starting from',{exact:true}).fill('Station');await page.getByRole('button',{name:'Mapped station',exact:true}).click();
 await page.getByLabel('Going to',{exact:true}).fill('Campus');await page.getByRole('button',{name:'Mapped campus',exact:true}).click();
 await page.getByRole('button',{name:'Show available rides',exact:true}).click();await expect(page.getByRole('button',{name:'View ride from Public library',exact:true})).toBeVisible();
 expect(state.calls.find(c=>c.name==='recommend_rides_with_feedback')?.args.p_destination).toBe('');expect(state.calls.filter(c=>c.name==='get_discovery_map').length).toBeGreaterThan(0);
 state.routePlan={origin:{latitude:24.8,longitude:67},destination:{latitude:24.9,longitude:67.1},mode:'fastest'};
 await page.getByRole('button',{name:'Update results',exact:true}).click();await expect(page.getByText('No rides found',{exact:true})).toBeVisible();await expect(page.getByRole('button',{name:'View ride from Public library',exact:true})).toHaveCount(0);
});

test('passenger discovery and trip previews have no route-changing controls',async({page})=>{
 const state=await provider(page);state.mapPins=true;state.routePlan={origin:{latitude:31.5,longitude:74.3},destination:{latitude:31.6,longitude:74.4},mode:'fastest'};await signIn(page);await page.getByRole('button',{name:'Find a ride',exact:true}).click();
 await expect(page.getByRole('button',{name:/^(Fastest|Shortest|Route options)$/})).toHaveCount(0);await page.getByRole('button',{name:'Show available rides',exact:true}).click();await expect(page.getByText('Driving estimate · no live traffic.',{exact:true})).toBeVisible();await expect(page.getByRole('button',{name:/^(Fastest|Shortest|Route options)$/})).toHaveCount(0);
 await page.getByRole('button',{name:'View ride from Public library',exact:true}).click();await expect(page.getByText('Driving estimate · no live traffic.',{exact:true})).toBeVisible();await expect(page.getByRole('button',{name:/^(Fastest|Shortest|Route options)$/})).toHaveCount(0);
});

test('student searches real-shaped results, confirms a public pickup, requests one seat and cancels it',async({page})=>{
  const state=await provider(page);await signIn(page);await openRide(page);
  await page.getByRole('button',{name:'Choose public pickup',exact:true}).click();await page.getByRole('button',{name:'Public pickup: Choose',exact:true}).click();await page.getByRole('radio',{name:'Public library entrance',exact:true}).click();
  await page.getByRole('button',{name:'Review seat request',exact:true}).click();await acknowledge(page);
  await page.getByRole('button',{name:'Send seat request',exact:true}).dblclick();await expect(page.getByText('Awaiting driver',{exact:true}).first()).toBeVisible();
  expect(state.calls.filter(c=>c.name==='request_booking')).toHaveLength(1);
  await page.getByRole('button',{name:'Cancel my request',exact:true}).click();await acknowledge(page);await page.getByRole('button',{name:'Confirm booking cancellation',exact:true}).click();
  await expect(page.getByText('Cancelled',{exact:true}).first()).toBeVisible();expect(state.calls.filter(c=>c.name==='cancel_booking')).toHaveLength(1);
});
test('driver confirms a request, starts safely and completes the trip without double actions',async({page})=>{
  const state=await provider(page,'driver');await signIn(page);await page.getByRole('button',{name:'My trips',exact:true}).click();await page.getByRole('button',{name:'Open trip from Public library',exact:true}).click();
  await page.getByRole('button',{name:'Accept Demo Passenger',exact:true}).click();await acknowledge(page);await page.getByRole('button',{name:'Confirm seat acceptance',exact:true}).click();
  await expect(page.getByText('Seat confirmed',{exact:true})).toBeVisible();await page.getByRole('button',{name:'Start trip',exact:true}).click();await acknowledge(page);await page.getByRole('button',{name:'Confirm trip start',exact:true}).click();
  await expect(page.getByTestId('screen-live-trip-map')).toBeVisible();await page.getByTestId('screen-live-trip-map').getByRole('button',{name:'Go back',exact:true}).click();await expect(page.getByText('Focus on the road',{exact:true})).toBeVisible();await page.getByRole('button',{name:'Complete trip',exact:true}).click();await acknowledge(page);await page.getByRole('button',{name:'Confirm trip completion',exact:true}).click();
  await expect(page.getByText('Completed',{exact:true})).toBeVisible();for(const name of ['accept_booking','start_ride','complete_ride'])expect(state.calls.filter(c=>c.name===name)).toHaveLength(1);
});
test('unknown seat-request outcome exposes no SQL detail and reconciles without repeating the mutation',async({page})=>{
  const state=await provider(page);state.lost=true;await signIn(page);await openRide(page);
  await page.getByRole('button',{name:'Choose public pickup',exact:true}).click();await page.getByRole('button',{name:'Public pickup: Choose',exact:true}).click();await page.getByRole('radio',{name:'Public library entrance',exact:true}).click();await page.getByRole('button',{name:'Review seat request',exact:true}).click();await acknowledge(page);
  await page.getByRole('button',{name:'Send seat request',exact:true}).click();await expect(page.getByRole('button',{name:'Check latest status',exact:true})).toBeVisible();
  await expect(page.getByText('PRIVATE SQL DETAIL')).toHaveCount(0);await page.getByRole('button',{name:'Check latest status',exact:true}).click();
  await expect(page.getByText('Awaiting driver',{exact:true}).first()).toBeVisible();expect(state.calls.filter(c=>c.name==='request_booking')).toHaveLength(1);expect(state.calls.filter(c=>c.name==='resolve_ride_operation')).toHaveLength(1);
});
test('driver publishes a public-landmark ride with a bounded approved vehicle and explicit consent',async({page})=>{
  const state=await provider(page,'driver');await signIn(page);await page.getByRole('button',{name:'Offer a ride',exact:true}).click();
  await page.getByRole('button',{name:'Vehicle: Choose',exact:true}).click();await page.getByRole('radio',{name:'Demo Car · White',exact:true}).click();
  await page.getByLabel('From (public area)',{exact:true}).fill('Public station');await page.getByLabel('To (public destination)',{exact:true}).fill('Demo campus');await page.getByRole('button',{name:'Continue',exact:true}).click();
  await page.getByLabel('Public meeting point 1',{exact:true}).fill('Station public entrance');await page.getByRole('button',{name:'Continue',exact:true}).click();
  await page.getByLabel('Date (DD/MM/YYYY)',{exact:true}).fill('02/01/2090');await page.getByLabel('Departure time (24-hour)',{exact:true}).fill('08:00');await page.getByLabel('Contribution per seat (PKR)',{exact:true}).fill('100.50');
  await page.getByRole('button',{name:'Continue',exact:true}).click();await expect(page.getByRole('button',{name:'Publish ride',exact:true})).toBeDisabled();await acknowledge(page);await page.getByRole('button',{name:'Publish ride',exact:true}).click();
  await expect(page.getByTestId('screen-ride-detail')).toBeVisible();await expect(page.getByText('Public station → Demo campus',{exact:true})).toBeVisible();
  const sent=state.calls.filter(c=>c.name==='publish_ride');expect(sent).toHaveLength(1);expect(sent[0]!.args).toMatchObject({p_vehicle_id:vehicleId,p_contribution:100.5,p_seats:1,p_pickups:[{label:'Station public entrance'}]});
  expect(Object.keys(sent[0]!.args).sort()).toEqual(['p_operation_id','p_vehicle_id','p_origin','p_destination','p_departure_at','p_seats','p_contribution','p_pickups'].sort());
});
test('no approved vehicle guides to an application; revoked detail never reveals participants',async({page})=>{
  const state=await provider(page);state.eligible=false;await signIn(page);await page.getByRole('button',{name:'Offer a ride',exact:true}).click();
  await expect(page.getByRole('button',{name:'View driver application',exact:true})).toBeVisible();await expect(page.getByRole('button',{name:'Publish ride',exact:true})).toHaveCount(0);
  await page.getByRole('button',{name:'Go back',exact:true}).click();state.denied=true;await page.getByRole('button',{name:'My trips',exact:true}).click();
  await expect(page.getByText('Current university or driver approval is needed for this action. Check Requests for your status.',{exact:true})).toBeVisible();await expect(page.getByText('PRIVATE SQL DETAIL')).toHaveCount(0);
});
test('narrow dark ride details retain readable spacing, hidden indicators and reachable actions',async({page})=>{
  await page.setViewportSize({width:320,height:640});await provider(page);await signIn(page);await openRide(page);
  await page.getByRole('button',{name:'Appearance',exact:true}).click();await page.getByRole('radio',{name:'Dark',exact:true}).click();
  await expect(page.getByRole('button',{name:'Done',exact:true})).toHaveCount(0);
  await expect(page.getByTestId('screen-ride-detail')).toHaveCSS('background-color','rgb(7, 14, 12)');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await expect(page.getByRole('button',{name:'Choose public pickup',exact:true})).toBeInViewport({ratio:1});
  expect((await page.getByRole('button',{name:'Choose public pickup',exact:true}).boundingBox())!.height).toBeGreaterThanOrEqual(48);
  await page.screenshot({path:'test-results/auth/ride-detail-dark.png'});
});
test('ride entry deep links stay behind account authentication',async({page})=>{
  test.setTimeout(120000); // Direct route chunks may compile before any app code runs.
  await mockProvider(page);
  for(const [path,screen] of [['/rides','screen-find-rides'],['/rides/offer','screen-offer-ride'],['/rides/trips','screen-my-trips'],[`/rides/${rideId}`,'screen-ride-detail']] as const){
    await page.goto(path);
    await expect(page.getByTestId(screen)).toHaveCount(0);
    await expect(page.getByTestId('screen-sign-in')).toBeVisible({timeout:45000});
    await expect(page).toHaveURL('/sign-in');
    await expect(page.getByTestId(screen)).toHaveCount(0);
  }
});
test('driver decline and cancel-all actions reconcile into trip history',async({page})=>{
  const state=await provider(page,'driver');await signIn(page);await page.getByRole('button',{name:'My trips',exact:true}).click();await page.getByRole('button',{name:'Open trip from Public library',exact:true}).click();
  await page.getByRole('button',{name:'Decline Demo Passenger',exact:true}).click();await acknowledge(page);await page.getByRole('button',{name:'Confirm request decline',exact:true}).click();
  await expect(page.getByRole('button',{name:'Decline Demo Passenger',exact:true})).toHaveCount(0);expect(state.calls.filter(c=>c.name==='reject_booking')).toHaveLength(1);
  await page.getByRole('button',{name:'Cancel this ride',exact:true}).click();await acknowledge(page);await page.getByRole('button',{name:'Confirm ride cancellation',exact:true}).click();await expect(page.getByText('Cancelled',{exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Go back',exact:true}).click();await page.getByRole('button',{name:'History',exact:true}).click();await expect(page.getByRole('button',{name:'Open trip from Public library',exact:true})).toBeVisible();
  expect(state.calls.filter(c=>c.name==='cancel_ride')).toHaveLength(1);
});
test('empty discovery and a ride becoming full have clear states without a seat request',async({page})=>{
  const state=await provider(page);state.empty=true;await signIn(page);await page.getByRole('button',{name:'Find a ride',exact:true}).click();await page.getByRole('button',{name:'Show available rides',exact:true}).click();await expect(page.getByText('No rides found',{exact:true})).toBeVisible();
  state.empty=false;await page.getByRole('button',{name:'Update results',exact:true}).click();await expect(page.getByRole('button',{name:'View ride from Public library',exact:true})).toBeVisible();
  state.remaining=0;await page.getByRole('button',{name:'View ride from Public library',exact:true}).click();await expect(page.getByText('White · 0 of 1 passenger seats available',{exact:true})).toBeVisible();await expect(page.getByRole('button',{name:'Review seat request',exact:true})).toHaveCount(0);
  expect(state.calls.filter(c=>c.name==='request_booking')).toHaveLength(0);
  await page.getByRole('button',{name:'Go back',exact:true}).click();await expect(page.getByTestId('screen-find-rides')).toBeVisible();
});
test('backgrounding clears participant data and revoked access cannot restore stale trip controls',async({page})=>{
  const state=await provider(page);await signIn(page);await openRide(page);
  await page.evaluate(()=>{Object.defineProperty(document,'visibilityState',{configurable:true,value:'hidden'});document.dispatchEvent(new Event('visibilitychange'));});await expect(page.getByText('Demo Driver',{exact:true})).toHaveCount(0);
  state.denied=true;await page.evaluate(()=>{Object.defineProperty(document,'visibilityState',{configurable:true,value:'visible'});document.dispatchEvent(new Event('visibilitychange'));});
  await expect(page.getByText('Current university or driver approval is needed for this action. Check Requests for your status.',{exact:true})).toBeVisible();await expect(page.getByText('Demo Driver',{exact:true})).toHaveCount(0);await expect(page.getByRole('button',{name:'Review seat request',exact:true})).toHaveCount(0);await expect(page.getByText('PRIVATE SQL DETAIL')).toHaveCount(0);
});
test('fuel estimate includes the driver, shows assumptions and keeps the published contribution editable',async({page})=>{
  const state=await provider(page,'driver');await signIn(page);await page.getByRole('button',{name:'Offer a ride',exact:true}).click();
  await page.getByRole('button',{name:'Vehicle: Choose',exact:true}).click();await page.getByRole('radio',{name:'Demo Car · White',exact:true}).click();
  await page.getByLabel('From (public area)',{exact:true}).fill('Public station');await page.getByLabel('To (public destination)',{exact:true}).fill('Demo campus');await page.getByRole('button',{name:'Continue',exact:true}).click();
  await page.getByLabel('Public meeting point 1',{exact:true}).fill('Public entrance');await page.getByRole('button',{name:'Continue',exact:true}).click();
  await page.getByRole('button',{name:/^Passenger seats:/}).click();await page.getByRole('radio',{name:'2 passengers',exact:true}).click();
  await page.getByRole('button',{name:'Estimate fuel share',exact:true}).click();await page.getByLabel('Estimated route distance (km)',{exact:true}).fill('20');
  await page.getByLabel('Fuel efficiency (km per litre)',{exact:true}).fill('15');await page.getByLabel('Your fuel price (PKR per litre)',{exact:true}).fill('270');
  await page.getByRole('button',{name:/^Expected occupants, including driver:/}).click();await page.getByRole('radio',{name:'3 people',exact:true}).click();
  await expect(page.getByText('PKR 120',{exact:true})).toBeVisible();await expect(page.getByText('Shared by 3 people, including the driver.',{exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Use this estimate',exact:true}).click();await expect(page.getByTestId('screen-fuel-calculator')).toHaveCount(0);
  await expect(page.getByLabel('Contribution per seat (PKR)',{exact:true})).toHaveValue('120.00');await page.getByLabel('Contribution per seat (PKR)',{exact:true}).fill('130.00');
  await page.getByRole('button',{name:'Continue',exact:true}).click();await expect(page.getByText('Fuel-share estimate',{exact:true})).toBeVisible();
  await expect(page.getByText('3 expected occupants, including driver · PKR 120 suggested per person',{exact:true})).toBeVisible();
  expect(state.calls.filter(c=>c.name==='publish_ride')).toHaveLength(0);expect(state.calls.every(c=>['get_my_driver_eligibility'].includes(c.name))).toBe(true);
  await page.screenshot({path:'test-results/auth/fuel-estimate-review.png'});
});


test('mapped fuel assistance reuses the selected route and preserves a manual distance override',async({page})=>{
  const state=await provider(page,'driver');await signIn(page);await page.getByRole('button',{name:'Offer a ride',exact:true}).click();
  await page.getByRole('button',{name:'Vehicle: Choose',exact:true}).click();await page.getByRole('radio',{name:'Demo Car · White',exact:true}).click();
  await page.getByLabel('From (public area)',{exact:true}).fill('Station');await page.getByRole('button',{name:'Mapped station',exact:true}).click();
  await page.getByLabel('To (public destination)',{exact:true}).fill('Campus');await page.getByRole('button',{name:'Mapped campus',exact:true}).click();
  await expect(page.getByText(/14.0 km/).first()).toBeVisible();await page.getByRole('button',{name:'Continue',exact:true}).click();
  await page.getByLabel('Public meeting point 1',{exact:true}).fill('Station');await page.getByRole('button',{name:'Mapped station',exact:true}).click();
  await expect(page.getByText(/14.0 km/).first()).toBeVisible();await page.getByRole('button',{name:'Continue',exact:true}).click();
  const reads=state.calls.filter(c=>c.name==='map-services').length;
  await page.getByRole('button',{name:'Estimate fuel share',exact:true}).click();const distance=page.getByLabel('Estimated route distance (km)',{exact:true});await expect(distance).toHaveValue('14.00');
  await distance.fill('20');await page.getByRole('button',{name:'Go back',exact:true}).last().click();await page.getByRole('button',{name:'Estimate fuel share',exact:true}).click();await expect(distance).toHaveValue('20');
  await page.getByRole('button',{name:'Use mapped route distance',exact:true}).click();await expect(distance).toHaveValue('14.00');expect(state.calls.filter(c=>c.name==='map-services')).toHaveLength(reads);
  expect(state.calls.some(c=>c.name==='publish_ride'||c.name==='publish_mapped_ride')).toBe(false);
});

test('optional ride preferences show truthful matches and keep results focused',async({page})=>{
  const state=await provider(page);await signIn(page);await page.getByRole('button',{name:'Find a ride',exact:true}).click();
  await page.getByRole('button',{name:'Ride preferences',exact:true}).click();await page.getByLabel('Preferred public pickup',{exact:true}).fill('Public library entrance');
  await page.getByLabel('Preferred time (24-hour)',{exact:true}).fill('11:00');await page.getByLabel('Preferred budget per seat (PKR)',{exact:true}).fill('150');
  await page.getByRole('button',{name:'Show available rides',exact:true}).click();await expect(page.getByText('Match \u00b7 95/100',{exact:true})).toBeVisible();
  await expect(page.getByText('Public pickup matches your search',{exact:true})).toBeVisible();await expect(page.getByLabel('Going to',{exact:true})).toHaveCount(0);
  await expect(page.getByText('Commute insights',{exact:true})).toBeVisible();await expect(page.getByText('Lowest shown contribution',{exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Sort rides: Best matches',exact:true}).click();await page.getByRole('radio',{name:'Lowest contribution',exact:true}).click();
  await expect(page.getByRole('button',{name:'Sort rides: Lowest contribution',exact:true})).toBeVisible();await expect(page.getByRole('button',{name:'View ride from Public library',exact:true})).toBeVisible();
  await page.getByRole('button',{name:'How matches work',exact:true}).click();await expect(page.getByText('Match points describe preference fit. They do not measure safety.',{exact:true})).toBeVisible();
  expect(state.calls.filter(c=>c.name==='recommend_rides_with_feedback')).toHaveLength(1);expect(state.calls.filter(c=>c.name==='search_rides')).toHaveLength(0);
  await page.screenshot({path:'test-results/auth/ride-matches.png'});
});

test('unavailable recommendations show departure-ordered list, while revocation never falls back',async({page})=>{
  const state=await provider(page);state.recommendationsUnavailable=true;await signIn(page);await page.getByRole('button',{name:'Find a ride',exact:true}).click();
  await page.getByRole('button',{name:'Ride preferences',exact:true}).click();await page.getByLabel('Preferred public pickup',{exact:true}).fill('Library');
  await page.getByRole('button',{name:'Show available rides',exact:true}).click();await expect(page.getByText('Showing available rides',{exact:true})).toBeVisible();
  await expect(page.getByRole('button',{name:'View ride from Public library',exact:true})).toBeVisible();await expect(page.getByText('Match \u00b7 95/100',{exact:true})).toHaveCount(0);
  const before=state.calls.filter(c=>c.name==='search_rides').length;state.denied=true;await page.getByRole('button',{name:'Update results',exact:true}).click();
  await expect(page.getByText('Current university or driver approval is needed for this action. Check Requests for your status.',{exact:true})).toBeVisible();
  await expect(page.getByRole('button',{name:'View ride from Public library',exact:true})).toHaveCount(0);expect(state.calls.filter(c=>c.name==='search_rides')).toHaveLength(before);await expect(page.getByText('PRIVATE SQL DETAIL')).toHaveCount(0);
});


test('embedded search map switches to list without changing eligible results',async({page})=>{
 const state=await provider(page);await signIn(page);await page.getByRole('button',{name:'Find a ride',exact:true}).click();await page.getByRole('button',{name:'Show available rides',exact:true}).click();
 await expect(page.getByTestId('interactive-web-map')).toBeVisible();await page.getByRole('button',{name:'List only',exact:true}).click();await expect(page.getByTestId('interactive-web-map')).toHaveCount(0);await expect(page.getByRole('button',{name:'View ride from Public library',exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Map and rides',exact:true}).click();await expect(page.getByTestId('interactive-web-map')).toBeVisible();expect(state.calls.filter(c=>c.name==='search_rides')).toHaveLength(1);
});
test('public start and destination pins publish as one shortest route without changing seat logic',async({page})=>{
 const state=await provider(page,'driver');await signIn(page);await page.getByRole('button',{name:'Offer a ride',exact:true}).click();await page.getByRole('button',{name:'Vehicle: Choose',exact:true}).click();await page.getByRole('radio',{name:'Demo Car · White',exact:true}).click();
 await page.getByLabel('From (public area)',{exact:true}).fill('Public station');await page.getByLabel('To (public destination)',{exact:true}).fill('Demo campus');
 for(const [button,x] of [['Choose start on map',110],['Choose destination on map',200]] as const){await page.getByRole('button',{name:button,exact:true}).click();const canvas=page.getByTestId('screen-public-pin').locator('canvas');await expect(canvas).toBeVisible({timeout:20000});await canvas.click({position:{x,y:150}});await page.getByRole('button',{name:'Use this location',exact:true}).click();}
 await page.getByRole('button',{name:'Route options',exact:true}).click();await page.getByRole('radio',{name:'Use alternative route',exact:true}).click();await page.screenshot({path:'test-results/auth/public-route-planner.png'});await page.getByRole('button',{name:'Continue',exact:true}).click();await page.getByLabel('Public meeting point 1',{exact:true}).fill('Station public entrance');await page.getByRole('button',{name:'Continue',exact:true}).click();await page.getByLabel('Date (DD/MM/YYYY)',{exact:true}).fill('02/01/2090');await page.getByLabel('Contribution per seat (PKR)',{exact:true}).fill('0');await page.getByRole('button',{name:'Continue',exact:true}).click();await acknowledge(page);await page.getByRole('button',{name:'Publish ride',exact:true}).click();await expect(page.getByTestId('screen-ride-detail')).toBeVisible();
 const request=state.calls.find(c=>c.name==='publish_mapped_ride');expect(request?.args.p_route_plan).toMatchObject({mode:'shortest',origin:{latitude:expect.any(Number),longitude:expect.any(Number)},destination:{latitude:expect.any(Number),longitude:expect.any(Number)}});expect(state.calls.filter(c=>c.name==='publish_ride')).toHaveLength(0);expect(request?.args.p_seats).toBe(1);
});
test('foreground GPS needs explicit consent, publishes a real browser-shaped sample and stops on close',async({page,context})=>{
 await context.grantPermissions(['geolocation']);await context.setGeolocation({latitude:31.5,longitude:74.3,accuracy:10});
 const state=await provider(page,'driver');state.bookingStatus='confirmed';await signIn(page);await page.getByRole('button',{name:'My trips',exact:true}).click();await page.getByRole('button',{name:'Open trip from Public library',exact:true}).click();await page.getByRole('button',{name:'Live trip map',exact:true}).click();
 await expect(page.getByRole('button',{name:'Share my live location',exact:true})).toBeDisabled();expect(state.calls.filter(c=>c.name==='begin_trip_location')).toHaveLength(0);
 await page.getByRole('checkbox',{name:'Share my location with confirmed trip participants',exact:true}).check();await page.getByRole('button',{name:'Share my live location',exact:true}).click();
 await expect(page.getByRole('button',{name:'Stop sharing my location',exact:true})).toBeVisible();await expect.poll(()=>state.calls.filter(c=>c.name==='update_trip_location').length).toBe(1);
 expect(state.calls.find(c=>c.name==='update_trip_location')?.args).toMatchObject({p_latitude:31.5,p_longitude:74.3,p_accuracy:10});
 await page.getByTestId('screen-live-trip-map').getByRole('button',{name:'Go back',exact:true}).click();await expect(page.getByTestId('screen-live-trip-map')).toHaveCount(0);await expect.poll(()=>state.liveSharing).toBe(false);
});
test('backgrounding the live map stops foreground GPS and removes displayed positions',async({page,context})=>{
 await context.grantPermissions(['geolocation']);await context.setGeolocation({latitude:31.5,longitude:74.3,accuracy:10});const state=await provider(page,'driver');state.bookingStatus='confirmed';
 await signIn(page);await page.getByRole('button',{name:'My trips',exact:true}).click();await page.getByRole('button',{name:'Open trip from Public library',exact:true}).click();await page.getByRole('button',{name:'Live trip map',exact:true}).click();await page.getByRole('checkbox',{name:'Share my location with confirmed trip participants',exact:true}).check();await page.getByRole('button',{name:'Share my live location',exact:true}).click();await expect(page.getByRole('button',{name:'Stop sharing my location',exact:true})).toBeVisible();
 await page.evaluate(()=>{Object.defineProperty(document,'visibilityState',{configurable:true,value:'hidden'});document.dispatchEvent(new Event('visibilitychange'));});await expect.poll(()=>state.liveSharing).toBe(false);await expect(page.getByText('Your location is shared · keep this screen open',{exact:true})).toHaveCount(0);
});
test('live approval denial clears GPS and presents no private provider details',async({page,context})=>{
 await context.grantPermissions(['geolocation']);await context.setGeolocation({latitude:31.5,longitude:74.3,accuracy:10});const state=await provider(page,'driver');state.bookingStatus='confirmed';
 await signIn(page);await page.getByRole('button',{name:'My trips',exact:true}).click();await page.getByRole('button',{name:'Open trip from Public library',exact:true}).click();await page.getByRole('button',{name:'Live trip map',exact:true}).click();await page.getByRole('checkbox',{name:'Share my location with confirmed trip participants',exact:true}).check();await page.getByRole('button',{name:'Share my live location',exact:true}).click();await expect(page.getByRole('button',{name:'Stop sharing my location',exact:true})).toBeVisible();
 state.denied=true;await page.getByRole('button',{name:'Refresh locations',exact:true}).click();await expect(page.getByText('Live sharing needs a confirmed trip near departure and current approvals.',{exact:true})).toBeVisible();await expect(page.getByText('Your location is shared · keep this screen open',{exact:true})).toHaveCount(0);await expect(page.getByText('PRIVATE SQL DETAIL')).toHaveCount(0);
});
test('browser pin picker retains manual landmarks without using the Android-only provider key',async({page})=>{
 const calls=[] as string[];page.on('request',r=>{if(r.url().includes('api.maptiler.com'))calls.push('map-request');});
 await provider(page,'driver');await signIn(page);await page.getByRole('button',{name:'Offer a ride',exact:true}).click();await page.getByRole('button',{name:'Vehicle: Choose',exact:true}).click();await page.getByRole('radio',{name:'Demo Car \u00b7 White',exact:true}).click();
 await page.getByLabel('From (public area)',{exact:true}).fill('Public station');await page.getByLabel('To (public destination)',{exact:true}).fill('Demo campus');await page.getByRole('button',{name:'Continue',exact:true}).click();
 await expect(page.getByRole('button',{name:'Choose public meeting point 1 on map',exact:true})).toBeEnabled();await page.getByLabel('Public meeting point 1',{exact:true}).fill('Station public entrance');await page.getByRole('button',{name:'Choose public meeting point 1 on map',exact:true}).click();
 await expect(page.getByTestId('screen-public-pin')).toBeVisible();await expect(page.getByTestId('screen-public-pin').getByTestId('interactive-web-map')).toBeVisible();await expect(page.getByRole('button',{name:'Use this location',exact:true})).toBeDisabled();
 await page.getByRole('button',{name:'Keep landmark without a pin',exact:true}).click();await expect(page.getByLabel('Public meeting point 1',{exact:true})).toHaveValue('Station public entrance');expect(calls).toHaveLength(0);
});


test('ride map rechecks access, preserves public landmark fallback and does not expose stale controls',async({page})=>{
 const state=await provider(page);await signIn(page);await openRide(page);await page.getByRole('button',{name:'View pickup map',exact:true}).click();
 await expect(page.getByTestId('screen-ride-map')).toBeVisible();await expect(page.getByText('The driver has shared landmark names without map pins.',{exact:true})).toBeVisible();await expect(page.getByText('1. Public library entrance',{exact:true}).last()).toBeVisible();
 await page.getByRole('button',{name:'Back to trip',exact:true}).click();state.denied=true;await page.getByRole('button',{name:'View pickup map',exact:true}).click();await expect(page.getByText('Current university or driver approval is needed for this action. Check Requests for your status.',{exact:true})).toBeVisible();await expect(page.getByText('1. Public library entrance \u00b7 no map pin',{exact:true})).toHaveCount(0);await expect(page.getByText('PRIVATE SQL DETAIL')).toHaveCount(0);
 expect(state.calls.filter(c=>c.name==='get_ride_map').length).toBeGreaterThanOrEqual(2);
});

test('ranked search maps use only current result IDs and return to the selected ride without browser tiles',async({page})=>{
 const state=await provider(page);state.mapPins=true;let requests=0;page.on('request',r=>{if(r.url().includes('api.maptiler.com'))requests++;});await signIn(page);await page.getByRole('button',{name:'Find a ride',exact:true}).click();await page.getByRole('button',{name:'Show available rides',exact:true}).click();await page.getByRole('button',{name:'Explore pickup maps',exact:true}).click();
 await expect(page.getByTestId('screen-ride-map')).toBeVisible();await expect(page.getByTestId('screen-ride-map').getByTestId('interactive-web-map')).toBeVisible();await page.getByRole('button',{name:'View this ride',exact:true}).click();await expect(page.getByTestId('screen-ride-detail')).toBeVisible();expect(state.calls.find(c=>c.name==='get_discovery_map')?.args.p_ride_ids).toEqual([rideId]);expect(requests).toBe(0);
});

test('discovery map drops changed rides and backgrounding closes the public preview',async({page})=>{
 const state=await provider(page);state.mapsMissing=true;await signIn(page);await page.getByRole('button',{name:'Find a ride',exact:true}).click();await page.getByRole('button',{name:'Show available rides',exact:true}).click();await page.getByRole('button',{name:'Explore pickup maps',exact:true}).click();await expect(page.getByText('These rides have changed',{exact:true})).toBeVisible();await expect(page.getByRole('button',{name:'View this ride',exact:true})).toHaveCount(0);
 await page.evaluate(()=>{Object.defineProperty(document,'visibilityState',{configurable:true,value:'hidden'});document.dispatchEvent(new Event('visibilitychange'));});await expect(page.getByTestId('screen-ride-map')).toHaveCount(0);
});

test('hard filters remain separate from preferences, retain choices and fit narrow screens',async({page})=>{
  await page.setViewportSize({width:320,height:740});const state=await provider(page);await signIn(page);await page.getByRole('button',{name:'Find a ride',exact:true}).click();
  await page.getByRole('button',{name:'Edit filters',exact:true}).click();await page.getByLabel('Starting area',{exact:true}).fill('Library');
  await page.getByLabel('Maximum per seat (PKR)',{exact:true}).fill('150');await page.getByLabel('Depart after',{exact:true}).fill('08:00');await page.getByLabel('Before',{exact:true}).fill('13:00');
  await page.getByRole('button',{name:'Seats available: 1 or more',exact:true}).click();await page.getByRole('radio',{name:'2 or more',exact:true}).click();
  await page.getByRole('button',{name:'Minimum driver rating: Any, including new drivers',exact:true}).click();await page.getByRole('radio',{name:'4 stars or higher',exact:true}).click();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  const box=await page.getByRole('button',{name:'Hide filters',exact:true}).boundingBox();expect(box!.width).toBeGreaterThanOrEqual(48);expect(box!.height).toBeGreaterThanOrEqual(48);
  await expect(page.getByRole('dialog', { name: 'Choose minimum driver rating', exact: true })).toBeHidden();
  await page.screenshot({path:'test-results/auth/ride-hard-filters-320.png'});
  await page.getByRole('button',{name:'Show available rides',exact:true}).click();await expect(page.getByRole('button',{name:'View ride from Public library',exact:true})).toBeVisible();
  expect(state.calls.find(c=>c.name==='search_filtered_rides')?.args).toMatchObject({p_origin:'Library',p_max_price:150,p_min_seats:2,p_min_rating:4});
  expect(state.calls.filter(c=>c.name==='search_rides')).toHaveLength(0);
  await page.getByRole('button',{name:'Change search',exact:true}).click();await page.getByRole('button',{name:'Edit filters',exact:true}).click();await expect(page.getByLabel('Maximum per seat (PKR)',{exact:true})).toHaveValue('150');
  await page.getByRole('button',{name:'Clear filters',exact:true}).click();await expect(page.getByLabel('Maximum per seat (PKR)',{exact:true})).toHaveValue('');
});

test('filtered endpoint failure never silently returns unfiltered rides',async({page})=>{
  const state=await provider(page);state.recommendationsUnavailable=true;await signIn(page);await page.getByRole('button',{name:'Find a ride',exact:true}).click();await page.getByRole('button',{name:'Edit filters',exact:true}).click();
  await page.getByLabel('Maximum per seat (PKR)',{exact:true}).fill('150');await page.getByRole('button',{name:'Show available rides',exact:true}).click();
  await expect(page.getByRole('alert')).toContainText('could not be confirmed');expect(state.calls.filter(c=>c.name==='search_filtered_rides')).toHaveLength(1);expect(state.calls.filter(c=>c.name==='search_rides')).toHaveLength(0);
  await expect(page.getByRole('button',{name:'View ride from Public library',exact:true})).toHaveCount(0);await expect(page.getByText('PRIVATE SQL DETAIL')).toHaveCount(0);
});

test('pickup distance without a public map pin asks for correction before searching',async({page})=>{
  const state=await provider(page);await signIn(page);await page.getByRole('button',{name:'Find a ride',exact:true}).click();await page.getByRole('button',{name:'Edit filters',exact:true}).click();await page.getByLabel('Pickup within (km)',{exact:true}).fill('2');
  await expect(page.getByText('Straight-line distance to a pinned public meeting point. Rides without pins are excluded.',{exact:true})).toBeVisible();await page.getByRole('button',{name:'Show available rides',exact:true}).click();
  await expect(page.getByRole('alert')).toContainText('Distance needs a public pickup pin');expect(state.calls.filter(c=>c.name==='search_filtered_rides'||c.name==='search_rides')).toHaveLength(0);
});

test('map locate is explicit, does not replace a public meeting pin and clears on leaving',async({page,context})=>{
 test.setTimeout(90000);await context.grantPermissions(['geolocation']);await context.setGeolocation({latitude:31.5204,longitude:74.3587,accuracy:12});
 await provider(page);await signIn(page);await page.getByRole('button',{name:'Find a ride',exact:true}).click();
 await page.getByRole('button',{name:'Choose starting from on map',exact:true}).click();await expect(page.getByTestId('screen-public-pin')).toBeVisible();
 await page.getByRole('button',{name:'My location',exact:true}).click();await expect(page.getByLabel('Finding your location',{exact:true})).toHaveCount(0);
 await expect(page.getByRole('button',{name:'Use this location',exact:true})).toBeDisabled();
 await page.getByLabel('Search a place',{exact:true}).fill('station');await page.getByRole('button',{name:'Mapped station',exact:true}).click();
 await page.getByRole('button',{name:'Use this location',exact:true}).click();await expect(page.getByLabel('Starting from',{exact:true})).toHaveValue('Mapped station');
});

test('smart commute reads history only after consent and ordinary search stays available',async({page})=>{
 const state=await provider(page);await signIn(page);await page.getByRole('button',{name:'Find a ride',exact:true}).click();
 expect(state.calls.filter(c=>c.name==='list_my_trips')).toHaveLength(0);await page.getByRole('button',{name:'Smart commute assistant',exact:true}).click();
 expect(state.calls.filter(c=>c.name==='list_my_trips')).toHaveLength(0);await page.getByRole('button',{name:'Analyze my completed trips',exact:true}).click();
 await expect(page.getByText('No repeated commute yet. Find a ride using the search below.',{exact:true})).toBeVisible();expect(state.calls.filter(c=>c.name==='list_my_trips')).toHaveLength(1);
 await page.getByRole('button',{name:'Keep ordinary search',exact:true}).click();await expect(page.getByLabel('Going to',{exact:true})).toBeVisible();
});
