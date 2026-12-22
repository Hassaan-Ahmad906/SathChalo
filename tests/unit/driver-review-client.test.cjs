const assert = require('node:assert/strict');
const { test } = require('node:test');
const { readFileSync } = require('node:fs');
const path = require('node:path'), ts = require('typescript');
const compile = file => ts.transpileModule(readFileSync(path.resolve(__dirname, '../../src/features/staff/', file), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
const studentCode = compile('staffReviewRepository.ts'), driverCode = compile('driverReviewRepository.ts');
const labels = { licence_front: 'Front', licence_back: 'Back', vehicle_registration: 'Registration', vehicle_photo: 'Vehicle' };
const id = n => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`, reviewer = id(1), requestId = id(2), operationId = id(3);
const signal = () => new AbortController().signal;
const session = { auth: { getSession: async () => ({ data: { session: { user: { id: reviewer }, access_token: 'synthetic-token' } }, error: null }) } };
function api(fetch = () => { throw Error('Unexpected network'); }) {
  const student = {}, driver = {};
  const requireSafe = name => {
    if (name.endsWith('/config')) return require('../../src/lib/supabase/config.ts');
    if (name.endsWith('/imageDataUri')) return require('../../src/lib/privacy/imageDataUri.ts');
    if (name.endsWith('/previewLease')) return require('../../src/lib/privacy/previewLease.ts');
    if (name.endsWith('/evidenceTypes')) return { evidenceLabels: { cnic_front: 'Front' } };
    if (name.endsWith('/driverRepository')) return { driverEvidenceLabels: labels };
    if (name === './staffReviewRepository') return student;
    throw Error('Unexpected module');
  };
  const env = { env: { EXPO_PUBLIC_SUPABASE_URL: 'https://synthetic.supabase.co', EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_synthetic_test_only' } };
  new Function('require', 'exports', 'fetch', 'process', studentCode)(requireSafe, student, fetch, env);
  new Function('require', 'exports', 'fetch', driverCode)(requireSafe, driver, fetch, env);
  return driver;
}
const summary = { requestId, fullName: 'Synthetic Driver', studentNo: 'DEMO-1', campusName: 'Demo Campus', universityName: 'Demo University', submittedAt: '2026-12-05T00:00:00Z' };
const details = { licenceNumber: 'SYNTHETIC-LICENCE', licenceClass: 'Motor car', expiresOn: '2099-06-30', plate: 'SYNTHETIC-PLATE', consentAcceptedAt: '2026-12-05T00:00:00Z' };
const application = () => ({ ...summary, email: 'driver@example.test', details, vehicle: { type: 'car', model: 'Demo Car', color: 'White', passengerCapacity: 3 }, documentKinds: Object.keys(labels), decisionOperationId: operationId, expiresAt: Date.now() + 30000 });
const approval = instance => ({ operationId, requestId, decision: 'approved', checks: Object.fromEntries(Object.keys(instance.driverReviewChecks).map(key => [key, true])), approvedVehicleTypes: ['car'], approvedCapacity: 2 });

test('driver viewer derives the current bearer and excludes unexpected binding/private fields from queue and application DTOs', async () => {
  const instance = api(async (url, init) => {
    assert.ok(url.endsWith('/driver-staff-verification')); assert.equal(init.headers.Authorization, 'Bearer synthetic-token');
    const body = JSON.parse(init.body); assert.deepEqual(Object.keys(body).sort(), body.operation === 'queue' ? ['operation'] : ['operation', 'requestId']);
    return Response.json(body.operation === 'queue' ? { items: [{ ...summary, privatePath: 'DO-NOT-KEEP' }], expiresAt: Date.now() + 30000 }
      : { ...application(), ownerId: id(9), sealedDetails: 'DO-NOT-KEEP', details: { ...details, unknown: 'DO-NOT-KEEP' } });
  });
  assert.deepEqual((await instance.loadDriverReviewQueue(session, reviewer, signal())).items, [summary]);
  assert.ok(!JSON.stringify(await instance.loadDriverReviewApplication(session, reviewer, requestId, signal())).includes('DO-NOT-KEEP'));
  await assert.rejects(instance.loadDriverReviewQueue(session, id(8), signal()), /Sign in again/);
});

test('driver application rejects invalid dates, cross-request payloads, malformed capacities, inherited kinds and expired leases', async () => {
  for (const change of [{ requestId: id(8) }, { details: { ...details, expiresOn: '2027-02-30' } }, { vehicle: { type: 'motorcycle', model: 'Demo', color: 'White', passengerCapacity: 2 } },
    { documentKinds: ['toString'] }, { documentKinds: ['licence_front', 'licence_front'] }, { expiresAt: Date.now() - 1 }]) {
    const instance = api(async () => Response.json({ ...application(), ...change }));
    await assert.rejects(instance.loadDriverReviewApplication(session, reviewer, requestId, signal()), /could not be loaded/);
  }
});

test('driver document reads retain bounded in-memory data and reject foreign kinds, MIME and oversized bytes', async () => {
  const instance = api(async () => new Response(new Uint8Array([1, 2, 3]), { headers: { 'content-type': 'image/png', 'x-preview-expires-at': String(Date.now() + 30000) } }));
  assert.equal((await instance.loadDriverReviewDocument(session, reviewer, requestId, 'licence_front', signal())).uri, 'data:image/png;base64,AQID');
  await assert.rejects(instance.loadDriverReviewDocument(session, reviewer, requestId, 'toString', signal()), /could not be loaded/);
  for (const [size, mime] of [[1, 'text/html'], [500001, 'image/png']]) {
    const invalid = api(async () => new Response(new Uint8Array(size), { headers: { 'content-type': mime, 'x-preview-expires-at': String(Date.now() + 30000) } }));
    await assert.rejects(invalid.loadDriverReviewDocument(session, reviewer, requestId, 'licence_front', signal()), /could not be loaded/);
  }
});

test('driver decisions require complete checks, bounded capacity, unique categories and actionable reasons before network work', async () => {
  const instance = api();
  for (const change of [{ checks: {} }, { approvedCapacity: 9 }, { approvedVehicleTypes: [] }, { approvedVehicleTypes: ['car', 'car'] }, { approvedVehicleTypes: ['forged'] }]) {
    await assert.rejects(instance.recordDriverReviewDecision(session, reviewer, { ...approval(instance), ...change }, signal()));
  }
  await assert.rejects(instance.recordDriverReviewDecision(session, reviewer, { requestId, operationId, decision: 'rejected', reasonCode: 'toString' }, signal()));
});

test('driver decision errors clear/reconcile without retries or leaked provider messages', async () => {
  for (const mode of ['network', 'conflict', 'denied', 'wrong-result']) {
    let calls = 0;
    const instance = api(async () => { calls++; if (mode === 'network') throw Error('PRIVATE NETWORK');
      return mode === 'wrong-result' ? Response.json({ operationId: id(8), status: 'verified' }) : Response.json({ error: 'PRIVATE SQL' }, { status: mode === 'denied' ? 403 : 409 }); });
    await assert.rejects(instance.recordDriverReviewDecision(session, reviewer, approval(instance), signal()), error => !error.message.includes('PRIVATE') && (error.uncertain || error.clearPrivate));
    assert.equal(calls, 1);
  }
});

test('real driver review client and real Edge handler agree on private decryption and canonical approval/rejection', async () => {
  const { createDriverStaffHandler } = await import('../../supabase/functions/_shared/driver-staff-handler.mjs');
  const { sealDriverDetails } = await import('../../supabase/functions/_shared/driver-details.mjs');
  const secrets = { encryptionKeyBase64: Buffer.alloc(32, 23).toString('base64'), keyVersion: 1 }, owner = id(6), vehicleId = id(7), now = Date.now(), calls = [];
  const sealed = await sealDriverDetails({ userId: owner, vehicleId, requestId, input: { ...details, consentAccepted: true, detailsAccurate: true, licenceBelongsToMe: true, vehicleUseAuthorized: true }, ...secrets });
  const handler = createDriverStaffHandler({ issuer: 'https://synthetic.supabase.co/auth/v1', secrets, admin: {
    auth: { getUser: async () => ({ data: { user: { id: reviewer, email: 'staff@example.test', email_confirmed_at: '2026-12-01T00:00:00Z', factors: [{ factor_type: 'totp', status: 'verified' }] } }, error: null }),
      getClaims: async () => ({ data: { claims: { sub: reviewer, iss: 'https://synthetic.supabase.co/auth/v1', aud: 'authenticated', role: 'authenticated', aal: 'aal2', amr: [{ method: 'totp' }], session_id: id(9), iat: Math.floor(now / 1000) - 60, exp: Math.floor(now / 1000) + 3600 } }, error: null }) },
    rpc: async (name, args) => {
      calls.push({ name, args });
      if (name === 'review_driver_verification') return { data: args.p_operation_id, error: null };
      return { error: null, data: { allowed: true, ...summary, ownerId: owner, vehicleId, keyVersion: 1, sealedDetails: Buffer.from(sealed.sealedDetails).toString('hex'), licenceClass: details.licenceClass,
        expiresOn: details.expiresOn, vehicleType: 'car', model: 'Demo Car', color: 'White', passengerCapacity: 3, email: 'driver@example.test', documentKinds: Object.keys(labels) } };
    },
  } });
  const instance = api(async (url, init) => handler(new Request(url, init)));
  const loaded = await instance.loadDriverReviewApplication(session, reviewer, requestId, signal());
  assert.equal(loaded.details.licenceNumber, details.licenceNumber); assert.equal(loaded.details.plate, details.plate);
  await instance.recordDriverReviewDecision(session, reviewer, approval(instance), signal());
  await instance.recordDriverReviewDecision(session, reviewer, { operationId, requestId, decision: 'rejected', reasonCode: 'unreadable_licence' }, signal());
  assert.equal(calls[1].args.p_decision, 'verified'); assert.equal(calls[1].args.p_approved_capacity, 2);
  assert.deepEqual(calls[1].args.p_approved_vehicle_types, ['car']); assert.equal(calls[2].args.p_decision, 'rejected');
  assert.deepEqual(calls[2].args.p_checks, {}); assert.equal(calls[2].args.p_approved_vehicle_types, null);
});
