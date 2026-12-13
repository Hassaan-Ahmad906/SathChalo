const assert=require('node:assert/strict');
const {test,before,after}=require('node:test');
const {readFileSync}=require('node:fs');
const {resolve}=require('node:path');
const ts=require('typescript');
const {PGlite}=require('@electric-sql/pglite');
const api={};new Function('exports',ts.transpileModule(readFileSync(resolve(__dirname,'../../src/features/feedback/feedbackRepository.ts'),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText)(api);
const db=new PGlite();let fixture,t,id;
before(async()=>{fixture=await import('../../supabase/tests/booking-fixture.mjs');({ids:t,id}=fixture);await db.exec(await fixture.schemaSQL());});after(()=>db.close());
function client(who){return {auth:{getSession:async()=>({data:{session:{user:{id:who},access_token:'synthetic_bound_session'}}})},rpc:(name,args)=>({
  setHeader:(header,value)=>{assert.equal(header,'Authorization');assert.equal(value,'Bearer synthetic_bound_session');return {abortSignal:async()=>{
    await db.exec('savepoint api;set local role authenticated');await db.query("select set_config('request.jwt.claim.sub',$1,true)",[who]);
    try{const result=await db.query('select public.'+name+'('+Object.keys(args).map((key,i)=>key+' => $'+(i+1)).join(',')+') result',Object.values(args));return {data:result.rows[0].result,error:null,status:200};}
    catch(error){await db.exec('rollback to savepoint api');return {data:null,error:{code:error.code,message:'PRIVATE'},status:error.code==='42501'?403:400};}
    finally{await db.exec('reset role;release savepoint api');}
  }};},
})};}
const signal=()=>new AbortController().signal;
async function run(fn){await db.exec('begin');try{await db.exec(fixture.fixtureSQL());
  await db.query("select set_config('request.jwt.claim.sub',$1,true)",[t.alice]);const b=(await db.query('select public.request_booking($1,$2,$3) r',[id(100),t.ride,t.pickup])).rows[0].r.bookingId;
  await db.query("select set_config('request.jwt.claim.sub',$1,true)",[t.driver]);await db.query('select public.accept_booking($1,$2)',[id(200),b]);
  await db.query('select public.start_ride($1,$2)',[id(300),t.ride]);await db.query('select public.complete_ride($1,$2)',[id(301),t.ride]);await fn(b);
}finally{await db.exec('rollback');}}
test('actual client and SQL agree on completed-trip rating and exact operation reconciliation',()=>run(async b=>{
  const c=client(t.alice),action={kind:'rating',operationId:id(500),score:5,comment:'Synthetic\ncomfortable trip.'};
  const result=await api.submitFeedback(c,t.alice,b,action,signal());assert.equal(result.rating.comment,'Synthetic comfortable trip.');assert.equal(result.rating.operationId,action.operationId);
  assert.deepEqual(await api.submitFeedback(c,t.alice,b,action,signal()),result);assert.deepEqual(await api.getFeedback(c,t.alice,b,signal()),result);
}));
test('private report response is owner-scoped and reconciles a stable exact reference',()=>run(async b=>{
  const c=client(t.alice),action={kind:'report',operationId:id(600),category:'misconduct',details:'Synthetic concern for campus review.'};
  const result=await api.submitFeedback(c,t.alice,b,action,signal());assert.equal(result.report.operationId,action.operationId);assert.equal(result.report.status,'open');
  assert.equal((await api.getFeedback(client(t.driver),t.driver,b,signal())).report,null);
  await assert.rejects(api.getFeedback(client(t.bob),t.bob,b,signal()),e=>!e.message.includes('PRIVATE'));
}));
test('invalid input and changed accounts fail before mutation; uncertain provider failure never loses its meaning',async()=>{
  let calls=0;const c={auth:{getSession:async()=>({data:{session:{user:{id:t.bob}}}})},rpc:()=>{calls++;throw Error('PRIVATE');}};
  await assert.rejects(api.getFeedback(c,t.alice,id(1),signal()));await assert.rejects(api.submitFeedback(c,t.bob,id(1),{kind:'rating',operationId:id(500),score:0,comment:''},signal()));assert.equal(calls,0);
  const failing={auth:client(t.alice).auth,rpc:()=>({setHeader:()=>({abortSignal:async()=>{throw Error('PRIVATE');}})})};
  await assert.rejects(api.submitFeedback(failing,t.alice,id(1),{kind:'rating',operationId:id(500),score:4,comment:''},signal()),e=>e.uncertain&&!e.message.includes('PRIVATE'));
});
