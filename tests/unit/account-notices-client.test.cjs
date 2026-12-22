const assert=require('node:assert/strict'),{test,before,after}=require('node:test'),{readFileSync}=require('node:fs'),{resolve}=require('node:path'),ts=require('typescript'),{PGlite}=require('@electric-sql/pglite');
const api={};new Function('exports',ts.transpileModule(readFileSync(resolve(__dirname,'../../src/features/staff/accountNoticesRepository.ts'),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText)(api);
const db=new PGlite();let fixture,t,id;before(async()=>{fixture=await import('../../supabase/tests/booking-fixture.mjs');({ids:t,id}=fixture);await db.exec(await fixture.schemaSQL());});after(()=>db.close());
async function sql(who,name,args=[],role='authenticated'){
  await db.exec('savepoint request;set local role '+role);await db.query("select set_config('request.jwt.claim.sub',$1,true)",[who??'']);
  try{const result=await db.query('select public.'+name+'('+args.map((_,i)=>'$'+(i+1)).join(',')+') r',args);return result.rows[0].r;}
  finally{await db.exec('reset role;release savepoint request');}
}
const signal=()=>new AbortController().signal;
function client(who){return {auth:{getSession:async()=>({data:{session:{user:{id:who},access_token:'synthetic_notice_session'}}})},rpc:(name,args)=>({setHeader:(header,value)=>{
  assert.equal(header,'Authorization');assert.equal(value,'Bearer synthetic_notice_session');return {abortSignal:async()=>({data:await sql(who,name,Object.values(args)),error:null,status:200})};
}})};}
test('a suspended account reads only its own notices and submits/reconciles one exact private appeal against real SQL',async()=>{
  await db.exec('begin');try{await db.exec(fixture.fixtureSQL());await db.query("insert into public.staff_assignments(user_id,role,university_id,campus_id) values($1,'university_admin',$2,$3)",[t.reviewer,t.university,t.campus]);
    const b=await sql(t.alice,'request_booking',[id(100),t.ride,t.pickup]),r=await sql(t.alice,'submit_report',[b.bookingId,id(600),'other','Synthetic campus misconduct concern.']);
    await sql(null,'review_report',[t.reviewer,true,r.report.id,id(700),'suspend','Synthetic campus restriction reason.'],'service_role');
    const c=client(t.driver),notices=await api.accountNotices(c,t.driver,signal());assert.equal(notices[0].action,'suspend');assert.deepEqual(await api.accountNotices(client(t.alice),t.alice,signal()),[]);
    const draft={decisionId:notices[0].id,operationId:id(800),details:'Synthetic private\nappeal statement.'};const result=await api.submitAppeal(c,t.driver,draft,signal());assert.equal(result.status,'open');assert.deepEqual(await api.submitAppeal(c,t.driver,draft,signal()),result);
    const after=await api.accountNotices(c,t.driver,signal());assert.equal(after[0].appealOperationId,draft.operationId);assert.equal(after[0].appealStatus,'open');
  }finally{await db.exec('rollback');}
});
test('a status-zero transport failure keeps appeal uncertainty and private provider errors never reach UI',async()=>{
  const c={auth:client(t.driver).auth,rpc:()=>({setHeader:()=>({abortSignal:async()=>({data:null,error:{message:'PRIVATE'},status:0})})})};
  await assert.rejects(api.submitAppeal(c,t.driver,{decisionId:id(81),operationId:id(800),details:'Synthetic appeal statement.'},signal()),e=>e.uncertain&&!e.message.includes('PRIVATE'));
});
