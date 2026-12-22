const assert=require('node:assert/strict');const{test,before,after}=require('node:test');const{readFileSync}=require('node:fs');const ts=require('typescript');
const api={};new Function('exports',ts.transpileModule(readFileSync('src/features/rides/rideRepository.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText)(api);
const {PGlite}=require('@electric-sql/pglite');const db=new PGlite();let t,fixture;
before(async()=>{fixture=await import('../../supabase/tests/booking-fixture.mjs');t=fixture.ids;await db.exec(await fixture.schemaSQL());});after(()=>db.close());
const signal=()=>new AbortController().signal;
test('actual client applies hard exclusions in real SQL, retains valid match DTOs and binds Pakistan time windows',async()=>{
  await db.exec('begin');try{await db.exec(fixture.fixtureSQL());await db.exec("update public.rides set departure_at='2090-01-02T06:00Z'");let calls=0;
    const client={auth:{getSession:async()=>({data:{session:{user:{id:t.alice}}}})},rpc:(name,args)=>({abortSignal:async()=>{
      calls++;assert.equal(name,'search_filtered_rides');assert.equal(args.p_from,'2090-01-02T05:00:00.000Z');assert.equal(args.p_until,'2090-01-02T07:00:00.000Z');
      await db.exec('set local role authenticated');await db.query("select set_config('request.jwt.claim.sub',$1,true)",[t.alice]);
      const keys=Object.keys(args),r=await db.query('select public.'+name+'('+keys.map((k,i)=>k+' => $'+(i+1)).join(',')+') r',Object.values(args));await db.exec('reset role');return {data:r.rows[0].r,error:null,status:200};
    }})};
    const r=await api.findFilteredRides(client,t.alice,'02/01/2090','Campus',null,{...api.emptyRideFilters,origin:'library',after:'10:00',before:'12:00',maxPrice:'125.50'},signal());
    assert.equal(calls,1);assert.equal(r.fallback,false);assert.equal(r.rides.length,1);assert.equal(r.rides[0].id,t.ride);assert.ok(r.rides[0].match);
  }finally{await db.exec('rollback');}
});
test('invalid filters and account changes issue no RPC; unavailable filtered search never falls back to unfiltered results',async()=>{
  let calls=0;const client={auth:{getSession:async()=>({data:{session:{user:{id:t.alice}}}})},rpc:()=>({abortSignal:async()=>{calls++;return {error:{code:'PGRST202',message:'PRIVATE'},status:404};}})};
  for(const f of [{maxDistance:'1'},{minRating:'5.5'},{minSeats:'0'},{maxPrice:'1.001'},{after:'12:00',before:'11:00'},{maxDistance:'1',pin:{latitude:NaN,longitude:74}}])await assert.rejects(api.findFilteredRides(client,t.alice,'02/01/2090','',null,{...api.emptyRideFilters,...f},signal()));
  await assert.rejects(api.findFilteredRides(client,t.bob,'02/01/2090','',null,{...api.emptyRideFilters,maxPrice:'100'},signal()));assert.equal(calls,0);
  await assert.rejects(api.findFilteredRides(client,t.alice,'02/01/2090','',null,{...api.emptyRideFilters,maxPrice:'100'},signal()),e=>!e.message.includes('PRIVATE'));assert.equal(calls,1);
});
