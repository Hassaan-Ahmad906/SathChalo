const assert = require('node:assert/strict');
const { test } = require('node:test');
const { readFileSync } = require('node:fs');
const ts = require('typescript');
const compiled = ts.transpileModule(readFileSync(require('node:path').resolve(__dirname, '../../src/features/driver/driverRepository.ts'), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
const id = '00000000-0000-4000-8000-000000000001', vehicleId = '00000000-0000-4000-8000-000000000002', requestId = '00000000-0000-4000-8000-000000000003';
const draft = { licenceNumber: 'SYNTHETIC-LICENCE', licenceClass: 'Motor car', expiry: '30/06/2099', vehicleType: 'car', model: 'Demo Car', color: 'White', plate: 'SYNTHETIC-PLATE', capacity: '3' };
function repo(fetch = () => { throw Error('Unexpected network'); }) {
  const result = {};
  new Function('require', 'exports', 'fetch', 'process', compiled)((name) => {
    if (name.endsWith('/config')) return require('../../src/lib/supabase/config.ts');
    if (name.endsWith('/evidenceFiles')) return { evidenceUploadBlob: (photo) => photo.blob };
    throw Error('Unexpected dependency');
  }, result, fetch, { env: { EXPO_PUBLIC_SUPABASE_URL: 'https://synthetic.supabase.co', EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_synthetic_test_only' } });
  return result;
}
function client({ mismatch = false, failVehicle = false } = {}) {
  const calls = [];
  return { calls, auth: { getSession: async () => ({ data: { session: { user: { id: mismatch ? vehicleId : id }, access_token: 'synthetic-token' } }, error: null }) },
    rpc: (name, args) => ({ abortSignal: async () => { calls.push({ name, args }); return { data: name === 'save_driver_draft' ? id : vehicleId, error: failVehicle && name === 'save_vehicle_draft' ? { message: 'PRIVATE SQL DETAIL' } : null }; } }) };
}
const signal = () => new AbortController().signal;
function photos(api, bytes = new Uint8Array([1, 2, 3])) { return Object.fromEntries(api.driverEvidenceKinds.map(kind => [kind, { size: bytes.length, blob: new Blob([bytes], { type: 'image/png' }) }])); }

test('driver date validation follows Pakistan end-of-day and rejects impossible/expired dates and invalid capacities', () => {
  const api = repo(), before = Date.parse('2026-12-05T18:59:59.000Z');
  assert.equal(api.licenceExpiryISO('05/12/2026', before), '2026-12-05');
  assert.equal(api.licenceExpiryISO('05/12/2026', before + 1000), null);
  for (const date of ['31/02/2099', '2027-12-31', '01/01/2020']) assert.equal(api.licenceExpiryISO(date, before), null);
  assert.equal(api.driverDraftErrors(draft, before).capacity, undefined);
  for (const change of [{ capacity: '9' }, { capacity: '1.5' }, { vehicleType: 'motorcycle', capacity: '2' }, { vehicleType: 'forged', capacity: '1' }]) assert.ok(api.driverDraftErrors({ ...draft, ...change }, before).capacity);
});

test('driver client rejects mismatched accounts, missing consent or evidence before any metadata write', async () => {
  const api = repo();
  for (const scenario of ['account', 'consent', 'photo']) {
    const db = client({ mismatch: scenario === 'account' }), images = photos(api);
    if (scenario === 'photo') delete images.licence_back;
    await assert.rejects(api.submitDriverApplication(db, id, draft, null, images, scenario !== 'consent', signal()));
    assert.equal(db.calls.length, 0);
  }
});

test('driver metadata RPCs exclude private fields and authority; four-part upload preserves the canonical contract', async () => {
  const db = client(); let sends = 0;
  const api = repo(async (url, init) => {
    sends++; assert.ok(url.endsWith('/submit-driver-verification')); assert.equal(init.headers.Authorization, 'Bearer synthetic-token');
    const form = init.body;
    assert.deepEqual([...form.keys()].sort(), ['details', 'vehicleId', 'licence_front', 'licence_back', 'vehicle_registration', 'vehicle_photo'].sort());
    assert.equal(form.get('vehicleId'), vehicleId);
    assert.deepEqual(JSON.parse(form.get('details')), { licenceNumber: draft.licenceNumber, licenceClass: draft.licenceClass, expiresOn: '2099-06-30', plate: draft.plate,
      consentAccepted: true, detailsAccurate: true, licenceBelongsToMe: true, vehicleUseAuthorized: true });
    return Response.json({ requestId, status: 'pending' }, { status: 201 });
  });
  assert.equal(await api.submitDriverApplication(db, id, draft, null, photos(api), true, signal()), requestId);
  assert.deepEqual(db.calls.map(call => call.name), ['save_driver_draft', 'save_vehicle_draft']);
  assert.deepEqual(db.calls[1].args, { p_vehicle_id: null, p_vehicle_type: 'car', p_model: 'Demo Car', p_color: 'White', p_passenger_capacity: 3 });
  assert.ok(!JSON.stringify(db.calls).includes(draft.licenceNumber)); assert.ok(!JSON.stringify(db.calls).includes(draft.plate)); assert.equal(sends, 1);
});

test('uncertain metadata or upload results never retry automatically and conceal private errors', async () => {
  for (const mode of ['metadata', 'network', 'server', 'conflict', 'malformed']) {
    const db = client({ failVehicle: mode === 'metadata' }); let sends = 0;
    const api = repo(async () => { sends++; if (mode === 'network') throw Error('PRIVATE NETWORK DETAIL');
      if (mode === 'malformed') return Response.json({ status: 'verified', requestId });
      return Response.json({ error: 'PRIVATE SQL DETAIL' }, { status: mode === 'conflict' ? 409 : 503 }); });
    await assert.rejects(api.submitDriverApplication(db, id, draft, null, photos(api), true, signal()), error => error.uncertain && !error.message.includes('PRIVATE'));
    assert.equal(sends, mode === 'metadata' ? 0 : 1); assert.equal(db.calls.length, 2);
  }
});

test('real driver client submits to the real upload handler and stores bound ciphertext with four private objects', async () => {
  const { createDriverUploadHandler } = await import('../../supabase/functions/_shared/driver-upload-handler.mjs');
  const { openDriverDetails } = await import('../../supabase/functions/_shared/driver-details.mjs');
  const { png } = await import('../../supabase/tests/evidence-fixture.mjs');
  const jpeg = require('jpeg-js'), stored = [], db = client(); let sealed;
  const secrets = { encryptionKeyBase64: Buffer.alloc(32, 19).toString('base64'), keyVersion: 1 };
  const handler = createDriverUploadHandler({ jpeg, secrets, admin: {
    auth: { getUser: async () => ({ data: { user: { id, email: 'synthetic@example.test', email_confirmed_at: '2026-12-01T00:00:00Z' } }, error: null }) },
    rpc: async (name, args) => {
      if (name === 'begin_driver_verification_upload') return { data: { requestId, snapshot: { licenceClass: draft.licenceClass, expiresOn: '2099-06-30' } }, error: null };
      if (name === 'submit_driver_verification') { sealed = args; return { data: requestId, error: null }; }
      throw Error('Unexpected server RPC');
    }, storage: { from: () => ({ upload: async (path) => { stored.push(path); return { error: null }; } }) },
  } });
  const api = repo(async (url, init) => handler(new Request(url, init)));
  await api.submitDriverApplication(db, id, draft, null, photos(api, png()), true, signal());
  assert.equal(stored.length, 4); assert.ok(stored.every(path => path.startsWith(`driver/${requestId}/`)));
  const opened = await openDriverDetails({ userId: id, vehicleId, requestId, sealedDetails: Uint8Array.from(Buffer.from(sealed.p_sealed_details.slice(2), 'hex')), ...secrets });
  assert.equal(opened.licenceNumber, draft.licenceNumber); assert.equal(opened.plate, draft.plate);
  assert.ok(!JSON.stringify(sealed).includes(draft.licenceNumber));
});
