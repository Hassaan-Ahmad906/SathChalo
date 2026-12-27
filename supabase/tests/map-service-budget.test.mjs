import assert from 'node:assert/strict';
import {before,after,test} from 'node:test';
import {PGlite} from '@electric-sql/pglite';
import {schemaSQL,fixtureSQL,ids as t} from './booking-fixture.mjs';
const db=new PGlite();before(async()=>db.exec(await schemaSQL()));after(()=>db.close());
async function fixture(run){await db.exec('begin');try{await db.exec(fixtureSQL());await run();}finally{await db.exec('rollback');}}
async function reserve(user,action='search',role='service_role'){
 await db.exec('savepoint op');try{await db.exec('set local role '+role);const result=(await db.query('select public.reserve_map_service($1,$2) result',[user,action])).rows[0].result;await db.exec('reset role;release savepoint op');return result;}catch(e){await db.exec('rollback to savepoint op;release savepoint op');throw e;}
}
test('map provider budgets are service-only and require current student approval',()=>fixture(async()=>{
 for(const role of ['anon','authenticated'])await assert.rejects(reserve(t.alice,'status',role),{code:'42501'});
 for(const user of [t.pending,null])await assert.rejects(reserve(user,'search'),{code:'42501'});
 assert.equal(await reserve(t.alice,'status'),true);assert.equal((await db.query('select count(*) n from sathchalo_private.map_service_day')).rows[0].n,0);
 await assert.rejects(reserve(t.alice,'other'),{code:'22023'});
}));
test('request burst caps are enforced before counters can exceed a free allowance',()=>fixture(async()=>{
 for(let i=0;i<4;i++)assert.equal(await reserve(t.alice),true);
 // Pin the current second; these calls share the same local database execution window.
 await db.exec("update sathchalo_private.map_service_window set second=date_trunc('second',clock_timestamp()),requests=4");
 assert.equal(await reserve(t.bob,'route'),false);assert.equal((await db.query('select routes from sathchalo_private.map_service_day')).rows[0].routes,0);
}));
test('separate global daily lookup and route ceilings stop all further upstream use',()=>fixture(async()=>{
 await db.exec("insert into sathchalo_private.map_service_day values((clock_timestamp() at time zone 'UTC')::date,900,1800)");
 assert.equal(await reserve(t.alice,'reverse'),false);assert.equal(await reserve(t.bob,'route'),false);
 assert.equal((await db.query('select requests from sathchalo_private.map_service_window')).rows[0].requests,0);
}));
test('per-user day quota and minute ceilings cannot be bypassed by reverse lookup or another account',()=>fixture(async()=>{
 await db.query("insert into sathchalo_private.map_service_user_day values((clock_timestamp() at time zone 'UTC')::date,$1,120,120)",[t.alice]);
 assert.equal(await reserve(t.alice,'search'),false);assert.equal(await reserve(t.alice,'route'),false);
 await db.exec("update sathchalo_private.map_service_window set minute=date_trunc('minute',clock_timestamp()),lookups=20,routes=30,requests=0");
 assert.equal(await reserve(t.bob,'reverse'),false);assert.equal(await reserve(t.bob,'route'),false);
}));
test('private budget counters reject all direct application/service reads',()=>fixture(async()=>{
 for(const role of ['anon','authenticated','service_role'])for(const table of ['map_service_day','map_service_user_day','map_service_window']){await db.exec('savepoint denied');try{await db.exec('set local role '+role);await assert.rejects(db.query('select * from sathchalo_private.'+table),{code:'42501'});}finally{await db.exec('rollback to savepoint denied;release savepoint denied');}}
}));
