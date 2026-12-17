import assert from 'node:assert/strict';
import { test } from 'node:test';
import { reviewRevision } from '../functions/_shared/review-revision.mjs';
const context = { kind:'student',reviewerId:'00000000-0000-4000-8000-000000000001',keyVersion:1,encryptionKeyBase64:Buffer.alloc(32,23).toString('base64') };
test('review revisions are stable across property ordering and reveal no private payload',async()=>{
 const first=await reviewRevision({...context,value:{requestId:'demo',identity:{cnic:'SYNTHETIC',phone:'DEMO'}}});
 assert.match(first,/^[0-9a-f]{64}$/);
 assert.equal(first,await reviewRevision({...context,value:{identity:{phone:'DEMO',cnic:'SYNTHETIC'},requestId:'demo'}}));
 assert.ok(!first.includes('SYNTHETIC'));
});
test('private content, request, reviewer, workflow, version and secret changes invalidate saved review choices',async()=>{
 const value={requestId:'demo',identity:{phone:'SYNTHETIC'}},first=await reviewRevision({...context,value});
 for(const change of [{value:{...value,identity:{phone:'CHANGED'}}},{value:{...value,requestId:'other'}},{reviewerId:'other'},
  {kind:'driver'},{keyVersion:2},{encryptionKeyBase64:Buffer.alloc(32,24).toString('base64')}])
  assert.notEqual(await reviewRevision({...context,value,...change}),first);
});
test('review revisions fail closed without valid server key material or a supported domain',async()=>{
 for(const change of [{encryptionKeyBase64:'invalid'},{keyVersion:0},{kind:'forged'}])await assert.rejects(reviewRevision({...context,value:{},...change}));
});
