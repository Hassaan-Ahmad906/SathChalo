import { createRequire } from 'node:module';
const { readPublicSupabaseConfig } = createRequire(import.meta.url)('../src/lib/supabase/config.ts');

const config = readPublicSupabaseConfig(process.env.EXPO_PUBLIC_SUPABASE_URL, process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
if (!config) {
  console.error('Supabase public configuration is missing or invalid. No values were printed.');
  process.exitCode = 1;
} else {
  try {
    const response = await fetch(`${config.url}/auth/v1/settings`, {
      headers: { apikey: config.publishableKey }, signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok) throw new Error('Provider settings request failed.');
    const settings = await response.json();
    console.log(JSON.stringify({ reachable: true, passwordProviderEnabled: settings.external?.email === true, googleProviderEnabled: settings.external?.google === true }));
  } catch {
    console.error('Unable to verify Supabase Auth connectivity. No configuration or response data was printed.');
    process.exitCode = 1;
  }
}
