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

const now=Date.parse('2026-12-28T00:00:00Z'),trip=(id,day=25,change={})=>({rideId:id,role:'passenger',origin:'Public station',destination:'Campus gate',departureAt:`2026-12-${day}T03:10:00Z`,rideStatus:'completed',bookingStatus:'completed',...change});
test('recent commute explains repeated completed journeys and Pakistan half-hour window without GPS',()=>{assert.deepEqual(api.recentCommute([trip('a'),trip('b',24)],now),{origin:'Public station',destination:'Campus gate',time:'08:00',count:2});});
test('history assistance rejects cancellations, no-shows, duplicates, future and old trips',()=>{for(const bad of [trip('a'),trip('b',24,{bookingStatus:'no_show'}),trip('b',24,{rideStatus:'cancelled'}),trip('b',24,{departureAt:'2090-01-01T00:00:00Z'}),trip('b',24,{departureAt:'2020-01-01T00:00:00Z'})])assert.equal(api.recentCommute([trip('a'),bad],now),null);});
test('separate directions are never merged and users with no repeat keep ordinary search',()=>{assert.equal(api.recentCommute([],now),null);assert.equal(api.recentCommute([trip('a'),trip('b',24,{origin:'Campus gate',destination:'Public station'})],now),null);});
test('deterministic history suggestions use only bounded own history and keep inputs untouched',()=>{const trips=[trip('a'),trip('b',24),trip('c',23,{role:'driver',bookingStatus:null})],copy=structuredClone(trips);assert.equal(api.recentCommute(trips,now).count,3);assert.deepEqual(trips,copy);assert.deepEqual(api.recentCommute(trips.slice().reverse(),now),api.recentCommute(trips,now));});
