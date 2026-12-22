const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const ts = require('typescript');
const code = ts.transpileModule(readFileSync('src/features/staff/workspaceRepository.ts', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
const id = n => '00000000-0000-4000-8000-' + String(n).padStart(12, '0');
test('system workspace reads a national campus catalogue and still rejects unbounded payloads', async () => {
  for (const count of [403, 1001]) {
    const api = {};
    new Function('require', 'exports', 'fetch', 'process', code)(name => {
      if (name.endsWith('/config')) return { readPublicSupabaseConfig: () => ({ url: 'https://synthetic.supabase.co', publishableKey: 'synthetic' }) };
      if (name.endsWith('/feedbackRepository')) return { reportCategories: {} };
      throw Error('Unexpected import');
    }, api, async () => new Response(JSON.stringify({ expiresAt: new Date(Date.now() + 55000).toISOString(), result:
      Array.from({ length: count }, (_, n) => ({ id: id(n + 1), universityId: id(9000), name: 'Synthetic campus', universityName: 'Synthetic university' }))
    })), { env: {} });
    const call = api.workspace({ auth: { getSession: async () => ({ data: { session: { user: { id: id(9999) }, access_token: 'synthetic' } } }) } }, id(9999), 'campuses', { role: 'system_admin' }, new AbortController().signal);
    if (count === 403) assert.equal((await call).data.length, 403);
    else await assert.rejects(call, /Workspace/);
  }
});
