// One synthetic public-landmark route. No user location or provider key output.
import { writeFileSync, mkdirSync } from 'node:fs';
const key = process.env.EXPO_PUBLIC_MAPTILER_API_KEY;
if (!key || !/^[A-Za-z0-9_-]{8,120}$/.test(key)) throw Error('MapTiler public key missing');
try {
  const response = await fetch('https://api.maptiler.com/routing/v1/directions?key=' + encodeURIComponent(key), {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(15000),
    headers: { 'Content-Type': 'application/json', 'User-Agent': 'SathChalo-Academic-Android/0.1' },
    body: JSON.stringify({ profile: 'car', profileOptions: { mode: 'shortest' }, locations: [{ lon: 74.3295, lat: 31.5822 }, { lon: 74.3436, lat: 31.5788 }], response: { units: 'km', language: 'en', encodePoints: false, additionalData: { detailLevel: 'legs' } } }),
  });
  const body = await response.json(), route = body.route;
  const result = { status: response.status, syntheticPublicPoints: true, mode: 'shortest', summaryKeys: Object.keys(route?.summary ?? {}), totalLength: route?.summary?.totalLength, totalTime: route?.summary?.totalTime, legs: route?.legs?.length, geometryIsArray: Array.isArray(route?.legs?.[0]?.geometry), coordinateDimensions: route?.legs?.[0]?.geometry?.[0]?.length };
  mkdirSync('.cache/maps', { recursive: true }); writeFileSync('.cache/maps/route-probe.json', JSON.stringify(result, null, 2));
  console.log(JSON.stringify(result)); if (!response.ok || !result.geometryIsArray) process.exitCode = 1;
} catch { console.error('Synthetic route probe failed; provider response and resource URL suppressed.'); process.exitCode = 1; }
