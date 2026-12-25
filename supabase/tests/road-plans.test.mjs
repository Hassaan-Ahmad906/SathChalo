import assert from 'node:assert/strict';
import { before,after,test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';
import { schemaSQL,fixtureSQL,ids as t,id } from './booking-fixture.mjs';
const db=new PGlite();before(async()=>db.exec(await schemaSQL()));after(()=>db.close());
async function fixture(run){await db.exec('begin');try{await db.exec(fixtureSQL());await run();}finally{await db.exec('rollback');}}
async function api(user,sql,args=[],role='authenticated'){await db.exec('savepoint op');try{await db.exec(`set local role ${role}`);await db.query("select set_config('request.jwt.claim.sub',$1,true)",[user??'']);const r=(await db.query(sql,args)).rows[0]?.result;await db.exec('reset role;release savepoint op');return r;}catch(e){await db.exec('rollback to savepoint op;release savepoint op');throw e;}}
const plan={origin:{latitude:31.5,longitude:74.3},destination:{latitude:31.6,longitude:74.4},mode:'shortest'};
const publish=(op=id(901),p=plan,user=t.driver)=>api(user,"select public.publish_mapped_ride($1,$2,'Public station','Campus library',now()+interval '1 day',1,0,$3,$4) result",[op,t.car,JSON.stringify([{label:'Public entrance'}]),JSON.stringify(p)]);
test('mapped publication atomically returns only public endpoints and preserves exact retries',()=>fixture(async()=>{
 const ride=await publish();assert.equal(await publish(),ride);const map=await api(t.alice,'select public.get_ride_map($1) result',[ride]);assert.deepEqual(map.routePlan,plan);
 await assert.rejects(publish(id(901),{...plan,mode:'fastest'}),{code:'23505'});
 assert.equal((await db.query('select count(*) n from sathchalo_private.ride_route_plans')).rows[0].n,1);
}));
test('invalid public plans roll back without publishing rides or returning secrets',()=>fixture(async()=>{
 for(const p of [null,{}, {...plan,mode:'flight'}, {...plan,origin:{latitude:91,longitude:74}}, {...plan,destination:plan.origin}, {...plan,privateAddress:'forbidden'}, {...plan,origin:{...plan.origin,private:'no'}}])await assert.rejects(publish(id(902),p),{code:'22023'});
 assert.equal((await db.query('select count(*) n from public.rides')).rows[0].n,2);
}));
test('pending and foreign-campus viewers cannot publish or read planned public routes',()=>fixture(async()=>{
 await assert.rejects(publish(id(903),plan,t.pending),{code:'42501'});const ride=await publish();
 for(const user of [t.pending,t.otherCampus,t.outsider,null])await assert.rejects(api(user,'select public.get_ride_map($1) result',[ride]),{code:'42501'});
}));
test('per-user day and serialized aggregate month routing caps fail closed',()=>fixture(async()=>{
 for(let i=0;i<40;i++)assert.equal(await api(t.alice,'select public.reserve_map_route() result'),true);
 assert.equal(await api(t.alice,'select public.reserve_map_route() result'),false);
 const month=(await db.query("select date_trunc('month',now())::date m")).rows[0].m;
 await db.query("insert into sathchalo_private.map_route_budget(month,user_id,day,requests) select $1,$2, date '2020-01-01'+s,10 from generate_series(1,496) s",[month,t.driver]);
 assert.equal(await api(t.bob,'select public.reserve_map_route() result'),false);
}));
test('route-plan storage and helpers deny direct authenticated/anonymous/service access',()=>fixture(async()=>{
 for(const role of ['anon','service_role']){await assert.rejects(api(t.driver,'select public.reserve_map_route() result',[],role),{code:'42501'});await assert.rejects(api(t.driver,'select * from sathchalo_private.ride_route_plans',[],role),{code:'42501'});}
 await assert.rejects(api(t.alice,'select * from sathchalo_private.map_route_budget'),{code:'42501'});
 await assert.rejects(api(t.alice,'select sathchalo_private.valid_route_plan($1) result',[JSON.stringify(plan)]),{code:'42501'});
}));
