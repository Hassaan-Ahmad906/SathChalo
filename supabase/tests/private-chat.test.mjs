import assert from 'node:assert/strict';
import {before,after,test} from 'node:test';
import {PGlite} from '@electric-sql/pglite';
import {schemaSQL,fixtureSQL,ids as t,id} from './booking-fixture.mjs';
const db=new PGlite();before(async()=>db.exec(await schemaSQL()));after(()=>db.close());
async function guard(run){await db.exec('savepoint op');try{const r=await run();await db.exec('release savepoint op');return r;}catch(e){await db.exec('rollback to savepoint op;release savepoint op');throw e;}}
async function api(user,sql,args=[],role='authenticated'){return guard(async()=>{assert.ok(['authenticated','anon','service_role'].includes(role));await db.exec('set local role '+role);await db.query("select set_config('request.jwt.claim.sub',$1,true)",[user??'']);const r=(await db.query(sql,args)).rows[0]?.result;await db.exec('reset role');return r;});}
async function fixture(run){await db.exec('begin');try{await db.exec(fixtureSQL());const b=await api(t.alice,'select public.request_booking($1,$2,$3) result',[id(100),t.ride,t.pickup]);await run(b.bookingId);}finally{await db.exec('rollback');}}
const send=(booking,user=t.alice,client=id(500),body='Meet at the public station entrance.')=>api(user,'select public.send_chat_message($1,$2,$3) result',[booking,client,body]);
const context=(booking,user=t.alice)=>api(user,'select public.get_chat_context($1) result',[booking]);
const messages=(booking,user=t.alice,after=0,limit=50)=>api(user,'select public.list_chat_messages($1,$2,$3) result',[booking,after,limit]);
const block=(booking,user=t.alice,op=id(600),blocked=true)=>api(user,'select public.set_chat_block($1,$2,$3) result',[booking,op,blocked]);
const read=(booking,user,seq)=>api(user,'select public.mark_chat_read($1,$2) result',[booking,seq]);
const count=async table=>Number((await db.query('select count(*) n from '+table)).rows[0].n);
test('pending booking participants exchange whitelisted immutable messages with server-derived senders',()=>fixture(async booking=>{
 const m=await send(booking);assert.equal(m.mine,true);assert.equal(m.clientId,id(500));assert.equal(m.body,'Meet at the public station entrance.');assert.match(m.seq,/^\d+$/);
 await send(booking,t.driver,id(501),'I will meet you at the public entrance.');
 const history=await messages(booking);assert.equal(history.messages.length,2);assert.equal(history.messages[1].mine,false);assert.equal(history.messages[1].clientId,null);
 assert.ok(!/senderId|phone|email|studentNo|licence|plate/.test(JSON.stringify(history)));assert.equal(history.context.canSend,true);
}));
test('client UUID retries create one message/event; altered body or booking conflicts and revocation denies replay',()=>fixture(async booking=>{
 const m=await send(booking);assert.deepEqual(await send(booking),m);assert.equal(await count('public.messages'),1);
 const n=(await db.query("select n.id,o.revision from public.notifications n join sathchalo_private.notification_outbox o on o.notification_id=n.id where n.type='message_received'")).rows;assert.equal(n.length,1);assert.equal(Number(n[0].revision),1);
 await assert.rejects(send(booking,t.alice,id(500),'Changed text'),{code:'23505'});
 const second=await api(t.alice,'select public.request_booking($1,$2,$3) result',[id(101),t.ride2,t.pickup2]);await assert.rejects(send(second.bookingId),{code:'23505'});
 await db.query("update public.profiles set verification_status='suspended' where id=$1",[t.alice]);await assert.rejects(send(booking),{code:'42501'});
}));
test('unread cursor is per participant, monotonic and cannot mark foreign/future sequences',()=>fixture(async booking=>{
 const m=await send(booking);assert.equal((await context(booking,t.driver)).unread,1);assert.equal((await context(booking)).unread,0);
 assert.equal((await read(booking,t.driver,m.seq)).unread,0);await read(booking,t.driver,0);assert.equal((await context(booking,t.driver)).readSeq,m.seq);
 const hints=await count('realtime.messages');await read(booking,t.driver,m.seq);assert.equal(await count('realtime.messages'),hints);
 await assert.rejects(read(booking,t.driver,'999999'),{code:'22023'});const next=await send(booking,t.alice,id(501),'Second public meeting message');
 assert.equal((await context(booking,t.driver)).unread,1);assert.equal((await messages(booking,t.driver,m.seq)).messages[0].id,next.id);
}));
test('server message and block spam limits reject new operations without duplicate notifications or hints',()=>fixture(async booking=>{
 for(let i=0;i<30;i++)await send(booking,t.alice,id(1000+i),'Synthetic public pickup message '+i);
 await assert.rejects(send(booking,t.alice,id(2000)),{code:'54000'});assert.equal(await count('public.messages'),30);
 const n=(await db.query("select o.revision from sathchalo_private.notification_outbox o join public.notifications n on n.id=o.notification_id where n.type='message_received'")).rows;assert.equal(n.length,1);assert.equal(Number(n[0].revision),30);
 await db.exec('update sathchalo_private.chat_budget set block_total=1000');await assert.rejects(block(booking),{code:'54000'});assert.equal(await count('public.user_blocks'),0);
}));
test('blocks are reciprocal for sending, owner-controlled, operation-bound and retain read-only history',()=>fixture(async booking=>{
 await send(booking);await block(booking);assert.equal((await context(booking)).blockedByYou,true);assert.equal((await context(booking,t.driver)).blocked,true);
 await assert.rejects(send(booking,t.driver,id(501)),{code:'42501'});await assert.rejects(send(booking,t.alice,id(502)),{code:'42501'});
 assert.equal((await messages(booking,t.driver)).messages.length,1);await assert.rejects(block(booking,t.alice,id(600),false),{code:'23505'});
 await block(booking,t.driver,id(601),false);assert.equal((await context(booking)).blocked,true);
 await block(booking,t.alice,id(602),false);assert.equal((await context(booking)).canSend,true);
 assert.equal((await block(booking,t.alice,id(600),true)).blocked,false);
}));
test('cancelled threads preserve participant history but never enable a new send',()=>fixture(async booking=>{
 await send(booking);await api(t.alice,'select public.cancel_booking($1,$2) result',[id(101),booking]);assert.equal((await context(booking)).reason,'closed');
 assert.equal((await messages(booking)).messages.length,1);await assert.rejects(send(booking,t.alice,id(501)),{code:'42501'});
 const inbox=await api(t.alice,'select public.list_my_chats(50) result');assert.equal(inbox[0].bookingId,booking);
}));
test('nonparticipants, cross-campus and suspended actors cannot fetch any message or join another account topic',()=>fixture(async booking=>{
 await send(booking);
 for(const user of [t.bob,t.otherCampus,t.outsider,t.pending,null]){await assert.rejects(context(booking,user),{code:'42501'});await assert.rejects(messages(booking,user),{code:'42501'});await assert.rejects(send(booking,user,id(550)),{code:'42501'});}
 await db.query('update public.profiles set campus_id=$1 where id=$2',[t.campus2,t.alice]);await assert.rejects(context(booking),{code:'42501'});
}));
test('drivers cannot initiate messages while driving; confirmed passengers can; completion is read only',()=>fixture(async booking=>{
 await api(t.driver,'select public.accept_booking($1,$2) result',[id(101),booking]);await api(t.driver,'select public.start_ride($1,$2) result',[id(102),t.ride]);
 assert.equal((await context(booking,t.driver)).reason,'driving');await assert.rejects(send(booking,t.driver),{code:'42501'});await send(booking);
 await api(t.driver,'select public.complete_ride($1,$2) result',[id(103),t.ride]);assert.equal((await context(booking)).canSend,false);assert.equal((await messages(booking)).messages.length,1);
}));
test('malformed text/cursors/limits and spam/cap failures are atomic; exact retries do not consume quota twice',()=>fixture(async booking=>{
 for(const body of ['', '   ','a'.repeat(2001),'Bad\rcontrol'])await assert.rejects(send(booking,t.alice,id(501),body),{code:'22023'});
 for(const pair of [[-1,50],[0,0],[0,51]])await assert.rejects(messages(booking,t.alice,...pair),{code:'22023'});
 const m=await send(booking);await db.exec('update sathchalo_private.chat_budget set message_total=5000');assert.deepEqual(await send(booking),m);await assert.rejects(send(booking,t.alice,id(502)),{code:'54000'});assert.equal(await count('public.messages'),1);
}));
test('message bodies never enter private broadcast records; channel RLS permits only current own-topic receives',()=>fixture(async booking=>{
 await send(booking);const hints=(await db.query('select payload,topic,private,event from realtime.messages')).rows;assert.ok(hints.length>=2);
 for(const h of hints){assert.deepEqual(h.payload,{});assert.equal(h.private,true);assert.equal(h.event,'refresh');assert.match(h.topic,/^sathchalo:user:[0-9a-f-]{36}$/);}
 await db.query("select set_config('realtime.topic',$1,true)",['sathchalo:user:'+t.alice]);
 assert.ok(await api(t.alice,'select public.can_receive_chat_hint($1) result',['sathchalo:user:'+t.alice]));
 assert.equal(await api(t.alice,'select public.can_receive_chat_hint($1) result',['sathchalo:user:'+t.driver]),false);
 const own=Number((await db.query('select count(*) n from realtime.messages where topic=$1',['sathchalo:user:'+t.alice])).rows[0].n);
 assert.equal(await api(t.alice,'select count(*)::integer result from realtime.messages'),own);
 await assert.rejects(api(t.alice,"insert into realtime.messages(topic,payload,event) values('x','{}','refresh') returning id result"),{code:'42501'});
}));
test('transport failure cannot roll back a durable message or its minimal notification',()=>fixture(async booking=>{
 await db.exec("create or replace function realtime.send(payload jsonb,event text,topic text,private boolean default true) returns void language plpgsql security definer as $$begin raise exception 'Transport unavailable';end;$$;");
 await send(booking);assert.equal(await count('public.messages'),1);
 assert.equal(Number((await db.query("select count(*) n from public.notifications where type='message_received'")).rows[0].n),1);
}));
test('direct API/service-role table access and private-helper execution are denied',()=>fixture(async booking=>{
 for(const role of ['anon','authenticated','service_role']){
  for(const table of ['public.messages','public.chat_reads','public.user_blocks','sathchalo_private.chat_budget','sathchalo_private.chat_block_operations'])await assert.rejects(api(t.alice,'select count(*) result from '+table,[],role),{code:'42501'});
  await assert.rejects(api(t.alice,'select sathchalo_private.chat_context($1,$2) result',[t.alice,booking],role),{code:'42501'});
 }
 for(const role of ['anon','service_role'])await assert.rejects(api(t.alice,'select public.list_my_chats(50) result',[],role),{code:'42501'});
}));
