const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const ts = require('typescript');
const source = ts.transpileModule(readFileSync('src/features/auth/campusChoice.ts', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
const id = n => '00000000-0000-4000-8000-' + String(n).padStart(12, '0');
const choice = { universityId: id(1), campusId: id(2) };
function load(store) { const api = {}; new Function('exports', 'require', source)(api, () => ({ campusChoiceStore: store })); return api; }
test('campus preference belongs only to its initiating account and stores no auth or approval fields', async () => {
  const map = new Map(), api = load({ get: async k => map.get(k), set: async (k,v) => map.set(k,v) });
  await api.rememberCampusChoice(id(3), { ...choice, role: 'system_admin', token: 'never-store' });
  assert.deepEqual(await api.readCampusChoice(id(3)), choice);
  assert.equal(await api.readCampusChoice(id(4)), null);
  assert.deepEqual(JSON.parse([...map.values()][0]), choice);
});
test('invalid, corrupt or unavailable local preferences fail safely without blocking authentication', async () => {
  for (const raw of ['{', 'null', '[]', '{"universityId":"wrong","campusId":"wrong"}', 'x'.repeat(201)]) {
    const api = load({ get: async () => raw }); assert.equal(await api.readCampusChoice(id(3)), null);
  }
  const api = load({ get: async () => { throw Error('Private device error'); }, set: async () => { throw Error('Private device error'); } });
  assert.equal(await api.readCampusChoice(id(3)), null);
  await api.rememberCampusChoice(id(3), choice);
});
