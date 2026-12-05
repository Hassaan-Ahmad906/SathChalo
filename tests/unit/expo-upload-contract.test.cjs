const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { test } = require('node:test');
const ts = require('typescript');

// Execute the installed Expo serializer and patch, rather than mocking their behavior.
function loadExpoSource(relative, dependencies = {}) {
  const source = readFileSync(resolve(__dirname, '../../node_modules/expo/src', relative), 'utf8');
  const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
  const result = {};
  new Function('exports', 'require', compiled)(result, (name) => {
    if (!(name in dependencies)) throw new Error('Unexpected serializer dependency');
    return dependencies[name];
  });
  return result;
}
const blobUtils = loadExpoSource('utils/blobUtils.ts');
const { convertFormDataAsync } = loadExpoSource('winter/fetch/convertFormData.ts', { '../../utils/blobUtils': blobUtils });
const { installFormDataPatch } = loadExpoSource('winter/FormData.ts');
class NativeFormData { constructor() { this._parts = []; } }
installFormDataPatch(NativeFormData);

test('installed Expo serializer accepts bytes-backed files for all evidence slots with intact MIME and content', async () => {
  const form = new NativeFormData();
  const pixels = new Uint8Array([255, 216, 255, 217]);
  const kinds = ['cnic_front', 'cnic_back', 'student_card_front', 'student_card_back', 'address_proof'];
  form.append('identity', JSON.stringify({ synthetic: true }));
  for (const kind of kinds) form.append(kind, { name: `${kind}.jpg`, type: 'image/jpeg', bytes: async () => pixels });
  const encoded = await convertFormDataAsync(form);
  const parsed = await new Response(encoded.body, { headers: { 'content-type': `multipart/form-data; boundary=${encoded.boundary}` } }).formData();
  assert.equal(parsed.get('identity'), '{"synthetic":true}');
  for (const kind of kinds) {
    const photo = parsed.get(kind);
    assert.equal(photo.type, 'image/jpeg'); assert.equal(photo.name, `${kind}.jpg`);
    assert.deepEqual(new Uint8Array(await photo.arrayBuffer()), pixels);
  }
  assert.ok(!new TextDecoder().decode(encoded.body).includes('file:///'));
});

test('URI-only photo objects reproduce the transport failure before a request can be sent', async () => {
  const form = new NativeFormData();
  form.append('cnic_front', { uri: 'file:///synthetic-cache/photo.jpg', type: 'image/jpeg', name: 'cnic_front.jpg' });
  await assert.rejects(convertFormDataAsync(form), /Unsupported FormDataPart implementation/);
});
