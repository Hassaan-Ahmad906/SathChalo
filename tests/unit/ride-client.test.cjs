const assert=require('node:assert/strict');
const {test,before,after}=require('node:test');
const {readFileSync}=require('node:fs');
const ts=require('typescript');
const {PGlite}=require('@electric-sql/pglite');
const api={};new Function('exports',ts.transpileModule(readFileSync(require('node:path').resolve(__dirname,'../../src/features/rides/rideRepository.ts'),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText)(api);
const db=new PGlite();let fixture,t,id;
before(async()=>{fixture=await import('../../supabase/tests/booking-fixture.mjs');({ids:t,id}=fixture);await db.exec(await fixture.schemaSQL());});after(()=>db.close());
function client(user){return {auth:{getSession:async()=>({data:{session:{user:{id:user}}},error:null})},rpc:(name,args)=>({abortSignal:async()=>{
  assert.match(name,/^[a-z_]+$/);await db.exec('begin;set local role authenticated');await db.query("select set_config('request.jwt.claim.sub',$1,true)",[user]);
  try{const keys=Object.keys(args);keys.forEach(key=>assert.match(key,/^p_[a-z_]+$/));const result=await db.query(`select public.${name}(${keys.map((key,i)=>`${key} => $${i+1}`).join(',')}) result`,keys.map(key=>key==='p_ride_ids'?args[key]:typeof args[key]==='object'&&args[key]!==null?JSON.stringify(args[key]):args[key]));await db.exec('commit');return {data:result.rows[0].result,error:null,status:200};}
  catch(e){await db.exec('rollback');return {data:null,error:{code:e.code,message:'PRIVATE SQL DETAIL'},status:e.code==='42501'?403:['40001','55000'].includes(e.code)?500:400};}
}})};}
const signal=()=>new AbortController().signal;
test('Pakistan departure parsing rejects impossible dates/times and handles midnight offsets',()=>{
  assert.equal(api.departureISO('05/12/2026','00:15'),'2026-12-04T19:15:00.000Z');
  for(const[day,time]of [['31/02/2027','08:00'],['00/01/2027','08:00'],['05/12/2026','24:00'],['05/12/2026','12:60']])assert.equal(api.departureISO(day,time),null);
  assert.equal(api.pakistanDate(Date.parse('2026-12-04T19:00:00Z')),'05/12/2026');
});
test('real mobile RPC client crosses the actual SQL publication, booking, cancellation, lifecycle and read contracts',async()=>{
  await db.exec(fixture.fixtureSQL());const driver=client(t.driver),alice=client(t.alice);
  const draft={vehicleId:t.car,origin:'Synthetic public station',destination:'Synthetic campus gate',date:api.pakistanDate(Date.now()+86400000),time:'15:30',seats:'2',contribution:'120.50',pickups:['Synthetic public entrance']};
  const ride=await api.publishRide(driver,t.driver,id(150),draft,3,signal());
  const search=await api.searchRides(alice,t.alice,draft.date,'Synthetic campus',signal());assert.equal(search.length,1);assert.equal(search[0].id,ride);
  let detail=await api.getRide(alice,t.alice,ride,signal());assert.equal(detail.role,'visitor');assert.deepEqual(detail.bookings,[]);
  await api.actOnRide(alice,t.alice,id(100),'request',ride,null,detail.pickupPoints[0].id,signal());
  assert.equal(await api.resolveOperation(alice,t.alice,{id:id(100),kind:'booking'},signal()),ride);
  detail=await api.getRide(driver,t.driver,ride,signal());assert.equal(detail.bookings.length,1);const booking=detail.bookings[0].id;
  await api.actOnRide(driver,t.driver,id(200),'accept',ride,booking,'',signal());
  assert.equal((await api.listTrips(alice,t.alice,false,signal()))[0].bookingStatus,'confirmed');
  await api.actOnRide(alice,t.alice,id(201),'cancel_booking',ride,booking,'',signal());
  assert.equal((await api.getRide(alice,t.alice,ride,signal())).seatsRemaining,2);assert.equal((await api.listTrips(alice,t.alice,true,signal()))[0].bookingStatus,'cancelled');
  await api.actOnRide(driver,t.driver,id(300),'start',ride,null,'',signal());await api.actOnRide(driver,t.driver,id(301),'complete',ride,null,'',signal());
  detail=await api.getRide(driver,t.driver,ride,signal());assert.equal(detail.status,'completed');assert.ok(detail.completedAt);
  assert.equal(await api.resolveOperation(driver,t.driver,{id:id(301),kind:'trip'},signal()),ride);
  assert.equal((await api.listTrips(driver,t.driver,true,signal()))[0].rideId,ride);
});
test('client masks real SQL authorization failures and does not send a mismatched account request',async()=>{
  await assert.rejects(api.getRide(client(t.outsider),t.outsider,t.ride,signal()),error=>error instanceof api.RideError&&!error.message.includes('PRIVATE SQL DETAIL'));
  let calls=0;const wrong={auth:{getSession:async()=>({data:{session:{user:{id:t.bob}}}})},rpc:()=>{calls++;throw Error('Unexpected');}};
  await assert.rejects(api.listTrips(wrong,t.alice,false,signal()));assert.equal(calls,0);
});
test('malformed successful decisions and unknown server failures remain uncertain without leaking provider errors',async()=>{
  const base={auth:{getSession:async()=>({data:{session:{user:{id:t.alice}}}})}};
  for(const result of [{data:null,error:null,status:200},{data:{operationId:id(100),rideId:t.ride,status:'confirmed',bookingId:t.car},error:null,status:200},
    {data:null,error:{code:'42501',message:'PRIVATE SQL DETAIL'},status:503}]){
    const broken={...base,rpc:()=>({abortSignal:async()=>result})};
    await assert.rejects(api.actOnRide(broken,t.alice,id(100),'accept',t.ride,id(999),'',signal()),e=>e.uncertain===true&&!e.message.includes('PRIVATE SQL DETAIL'));
  }
});
test('publication rejects invalid money, capacity and repeated/private-control landmark input before any RPC',async()=>{
  const draft={vehicleId:t.car,origin:'Public library',destination:'Campus gate',date:'01/01/2090',time:'08:00',seats:'2',contribution:'120.50',pickups:['Public library entrance']};
  assert.equal(api.publishErrors(draft,3),null);
  for(const patch of [{seats:'4'},{seats:'1.5'},{contribution:'NaN'},{contribution:'1.001'},{pickups:['Same',' same ']},{origin:'Private\naddress'}])assert.ok(api.publishErrors({...draft,...patch},3));
});
test('documented HTTP 500 rollback codes permit refresh, while a gateway error remains uncertain; no write is retried',async()=>{
  for(const[code,status,uncertain]of [['40001',500,false],['55000',500,false],['40001',503,true]]){
    let calls=0;const broken={auth:{getSession:async()=>({data:{session:{user:{id:t.driver}}}})},rpc:()=>({abortSignal:async()=>{calls++;return {data:null,error:{code,message:'PRIVATE SQL DETAIL'},status};}})};
    await assert.rejects(api.actOnRide(broken,t.driver,id(300),'start',t.ride,null,'',signal()),error=>error.uncertain===uncertain&&!error.message.includes('PRIVATE SQL DETAIL'));
    assert.equal(calls,1);
  }
});


test('real client validates actual SQL ranking and excludes private metadata',async()=>{
  const draft={vehicleId:t.car,origin:'Synthetic matching station',destination:'Synthetic matching campus',date:api.pakistanDate(Date.now()+86400000),time:'15:30',seats:'2',contribution:'120',pickups:['Synthetic matching public entrance']};
  await api.publishRide(client(t.driver),t.driver,id(850),draft,3,signal());
  const result=await api.findRecommendedRides(client(t.alice),t.alice,draft.date,draft.destination,{pickup:draft.pickups[0],time:'15:30',budget:'150'},signal());
  assert.equal(result.fallback,false);assert.equal(result.rides.length,1);assert.equal(result.rides[0].match.score,95);assert.equal(result.rides[0].match.rating,.5);
  assert.ok(!/latitude|longitude|email|driverId|plate/.test(JSON.stringify(result)));
  assert.ok(Math.abs(api.weightedMatch(.9,.8,1,.8)-87.5)<1e-9);
  assert.ok(Math.abs(api.weightedMatch(1,1,null,.5)-100*.8/.85)<1e-9);
});

test('recommendation availability falls back once, while denial, invalid input, account mismatch and abort do not',async()=>{
  const prefs={pickup:'Public library entrance',time:'08:00',budget:'150'};
  const ride={id:t.ride,origin:'Public library',destination:'Campus gate',departureAt:'2090-01-02T03:00:00Z',seatsRemaining:1,contribution:125,
    driverName:'Demo Driver',vehicle:{type:'car',model:'Demo Car',color:'White'},pickupPoints:[{id:t.pickup,label:'Public library entrance',sequence:1}]};
  for(const [code,status,fallback]of [['PGRST202',404,true],['42501',403,false],['22023',400,false],['XX000',503,true]]){
    const calls=[];const stub={auth:{getSession:async()=>({data:{session:{user:{id:t.alice}}}})},rpc:(name)=>({abortSignal:async()=>{calls.push(name);return name==='search_rides'?{data:[ride],error:null,status:200}:{data:null,error:{code,message:'PRIVATE SQL DETAIL'},status};}})};
    if(fallback){const result=await api.findRecommendedRides(stub,t.alice,'02/01/2090','Campus',prefs,signal());assert.equal(result.fallback,true);assert.equal(result.rides[0].match,undefined);assert.deepEqual(calls,['recommend_rides_with_feedback','search_rides']);}
    else{await assert.rejects(api.findRecommendedRides(stub,t.alice,'02/01/2090','Campus',prefs,signal()));assert.deepEqual(calls,['recommend_rides_with_feedback']);}
  }
  let calls=0;const wrong={auth:{getSession:async()=>({data:{session:{user:{id:t.bob}}}})},rpc:()=>{calls++;throw Error('Unexpected');}};
  await assert.rejects(api.findRecommendedRides(wrong,t.alice,'02/01/2090','Campus',prefs,signal()));
  await assert.rejects(api.findRecommendedRides(wrong,t.alice,'02/01/2090','Campus',{...prefs,budget:'1.001'},signal()));
  const controller=new AbortController();controller.abort();await assert.rejects(api.findRecommendedRides(wrong,t.alice,'02/01/2090','Campus',prefs,controller.signal));assert.equal(calls,0);
  const malformed={auth:{getSession:async()=>({data:{session:{user:{id:t.alice}}}})},rpc:name=>({abortSignal:async()=>({data:name==='search_rides'?[ride]:[{...ride,match:{score:999,privateContact:'MUST NOT APPEAR'}}],error:null,status:200})})};
  const safe=await api.findRecommendedRides(malformed,t.alice,'02/01/2090','Campus',prefs,signal());assert.equal(safe.fallback,true);assert.ok(!JSON.stringify(safe).includes('MUST NOT APPEAR'));
});


test('publication sends only explicitly selected public pins and rejects invalid pairs before transport',async()=>{
 const draft={vehicleId:t.car,origin:'Synthetic pinned station',destination:'Synthetic pinned campus',date:api.pakistanDate(Date.now()+86400000),time:'16:30',seats:'1',contribution:'100',pickups:['Synthetic pinned public entrance'],pins:[{latitude:31.5,longitude:74.3}]};
 const ride=await api.publishRide(client(t.driver),t.driver,id(860),draft,3,signal());const stored=(await db.query('select latitude,longitude from public.pickup_points where ride_id=$1',[ride])).rows[0];assert.equal(Number(stored.latitude),31.5);assert.equal(Number(stored.longitude),74.3);
 const result=await api.findRecommendedRides(client(t.alice),t.alice,draft.date,draft.destination,{pickup:draft.pickups[0],time:'16:30',budget:'100',pin:{latitude:31.5,longitude:74.3}},signal());assert.equal(result.rides[0].match.routeBasis,'public_waypoint_distance');assert.equal(result.rides[0].match.waypointDistanceKm,0);
 for(const pins of [[],[{latitude:91,longitude:0}],[{latitude:31,longitude:NaN}]])assert.ok(api.publishErrors({...draft,pins},3));
});


test('real map clients validate public coordinates against SQL and whitelist map metadata',async()=>{
 const rows=await api.searchRides(client(t.alice),t.alice,api.pakistanDate(Date.now()+86400000),'Synthetic pinned campus',signal());assert.equal(rows.length,1);
 const map=await api.getRideMap(client(t.alice),t.alice,rows[0].id,signal());assert.equal(map[0].points[0].latitude,31.5);
 const discovery=await api.getDiscoveryMaps(client(t.alice),t.alice,api.pakistanDate(Date.now()+86400000),'Synthetic pinned campus',[rows[0].id],signal());assert.deepEqual(discovery,map);
 await assert.rejects(api.getRideMap(client(t.outsider),t.outsider,rows[0].id,signal()));
 const malformed={auth:{getSession:async()=>({data:{session:{user:{id:t.alice}}}})},rpc:()=>({abortSignal:async()=>({data:{rideId:rows[0].id,points:[{id:t.pickup,label:'Public entrance',sequence:1,latitude:31,longitude:null}],privateContact:'MUST NOT APPEAR'},error:null,status:200})})};await assert.rejects(api.getRideMap(malformed,t.alice,rows[0].id,signal()));
});
