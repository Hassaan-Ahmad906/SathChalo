const assert = require('node:assert/strict'), { test } = require('node:test');
const ts = require('typescript'), fs = require('node:fs'), api = {};
new Function('exports', ts.transpileModule(fs.readFileSync('src/features/rides/commuteInsights.ts', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText)(api);
test('commute sorting preserves authorization membership and server recommendations without mutating results', () => {
  const rides = [{ id: 'b', contribution: 100, departureAt: '2026-12-28T04:00:00Z' }, { id: 'a', contribution: 0, departureAt: '2026-12-28T06:00:00Z' }, { id: 'c', contribution: 100, departureAt: '2026-12-28T03:00:00Z' }];
  assert.deepEqual(api.sortCommutes(rides, 'recommended'), rides);
  assert.deepEqual(api.sortCommutes(rides, 'contribution').map(r => r.id), ['a', 'b', 'c']);
  assert.deepEqual(api.sortCommutes(rides, 'departure').map(r => r.id), ['c', 'b', 'a']);
  assert.deepEqual(rides.map(r => r.id), ['b', 'a', 'c']);
  assert.deepEqual(api.commuteSummary(rides), { count: 3, lowest: 0 }); assert.deepEqual(api.commuteSummary([]), { count: 0, lowest: null });
});
test('fuel distance uses only fresh exact account, route and driver preference cache matches', () => {
  const now = Date.now(), points = [{ latitude: 31, longitude: 74 }, { latitude: 32, longitude: 74 }], key = 'owner:fastest:' + JSON.stringify(points);
  const cache = new Map([[key, { at: now, route: { mode: 'fastest', distanceKm: 12.347 } }]]);
  assert.equal(api.freshRouteDistance(cache, 'owner', points, 'fastest', now), '12.35');
  for (const [owner, path, mode] of [['other', points, 'fastest'], ['owner', points.slice().reverse(), 'fastest'], ['owner', points, 'shortest'], ['owner', [], 'fastest']]) assert.equal(api.freshRouteDistance(cache, owner, path, mode, now), null);
  assert.equal(api.freshRouteDistance(cache, 'owner', points, 'fastest', now + 900000), null);
  assert.equal(api.freshRouteDistance(cache, 'owner', points, 'fastest', now - 1), null);
});
