import { expect, type Page } from '@playwright/test';
import { corsHeaders, mockProvider, user } from './auth-provider';

const university = '00000000-0000-4000-8000-000000000011';
const campus = '00000000-0000-4000-8000-000000000021';
const factor = '00000000-0000-4000-8000-000000000061';
const pendingFactor = '00000000-0000-4000-8000-000000000062';
const otherFactor = '00000000-0000-4000-8000-000000000063';
const secret = 'A'.repeat(32); // Synthetic fixture only, never an enrolled provider secret.
export async function staffProvider(page: Page, options: { assigned?: boolean; verified?: boolean; incomplete?: boolean; invalidCode?: boolean; role?: 'university_admin' | 'coordinator' | 'system_admin' } = {}) {
  const state = { assigned: options.assigned !== false, verified: !!options.verified, incomplete: !!options.incomplete, enrolled: 0, challenged: 0, verifiedCalls: 0, removed: [] as string[] };
  let activeFactor = state.incomplete ? pendingFactor : factor;
  const factors = () => state.verified ? [{ id: activeFactor, factor_type: 'totp', status: 'verified', friendly_name: 'SathChalo staff' }]
    : state.incomplete ? [{ id: pendingFactor, factor_type: 'totp', status: 'unverified', friendly_name: 'SathChalo staff' }, { id: otherFactor, factor_type: 'totp', status: 'unverified', friendly_name: 'Other authenticator' }]
      : state.enrolled ? [{ id: activeFactor, factor_type: 'totp', status: 'unverified', friendly_name: 'SathChalo staff' }] : [];
  await mockProvider(page, {}, async (route) => {
    const request = route.request(), url = new URL(request.url());
    if (url.pathname === '/rest/v1/rpc/get_my_verification_support') {
      expect(request.method()).toBe('POST'); expect(request.postDataJSON()).toEqual({});
      return route.fulfill({ headers: corsHeaders, json: { campusName: null, universityName: null, contacts: [] } });
    }
    expect(request.method()).toBe('GET');
    if (url.pathname.endsWith('/profiles')) return route.fulfill({ headers: corsHeaders, json: [] });
    if (url.pathname.endsWith('/staff_assignments')) {
      expect(url.searchParams.get('user_id')).toBe(`eq.${user.id}`);
      return route.fulfill({ headers: corsHeaders, json: state.assigned ? [{ id: 'assignment-demo', role: options.role ?? 'university_admin', university_id: options.role === 'system_admin' ? null : university, campus_id: options.role === 'system_admin' ? null : campus, expires_at: null }] : [] });
    }
    if (url.pathname.endsWith('/universities')) return route.fulfill({ headers: corsHeaders, json: [{ id: university, name: 'Demo University' }] });
    if (url.pathname.endsWith('/campuses')) return route.fulfill({ headers: corsHeaders, json: [{ id: campus, university_id: university, name: 'Demo Campus' }] });
    return route.abort('blockedbyclient');
  });
  await page.route('https://sathchalo-browser-test.supabase.co/auth/v1/user', async (route) => route.fulfill({ headers: corsHeaders, json: { ...user, factors: factors() } }));
  await page.route('https://sathchalo-browser-test.supabase.co/auth/v1/factors**', async (route) => {
    const request = route.request(), url = new URL(request.url());
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: corsHeaders });
    if (url.pathname.endsWith('/factors') && request.method() === 'POST') {
      expect(request.postDataJSON()).toMatchObject({ factor_type: 'totp', friendly_name: 'SathChalo staff', issuer: 'SathChalo' });
      state.enrolled++; activeFactor = factor;
      return route.fulfill({ headers: corsHeaders, json: { id: factor, type: 'totp', totp: { secret, qr_code: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><rect width="20" height="20" fill="white"/><path d="M2 2H8V8H2Z" fill="black"/></svg>', uri: 'otpauth://totp/SathChalo:Synthetic?secret=' + secret } } });
    }
    if (request.method() === 'DELETE') {
      const id = url.pathname.split('/').at(-1)!;
      expect(id).toBe(pendingFactor); state.removed.push(id); state.incomplete = false;
      return route.fulfill({ headers: corsHeaders, json: { id } });
    }
    if (url.pathname.endsWith('/challenge')) {
      state.challenged++;
      return route.fulfill({ headers: corsHeaders, json: { id: 'synthetic-challenge', type: 'totp', expires_at: Math.floor(Date.now() / 1000) + 300 } });
    }
    if (url.pathname.endsWith('/verify')) {
      state.verifiedCalls++;
      expect(request.postDataJSON()).toMatchObject({ challenge_id: 'synthetic-challenge', code: '123456' });
      if (options.invalidCode) return route.fulfill({ status: 400, headers: corsHeaders, json: { code: 'mfa_verification_failed', msg: 'Invalid TOTP code' } });
      state.verified = true;
      const payload = { sub: user.id, role: 'authenticated', aal: 'aal2', exp: Math.floor(Date.now() / 1000) + 3600, amr: [{ method: 'totp', timestamp: Math.floor(Date.now() / 1000) }] };
      const jwt = `${Buffer.from('{"alg":"HS256","typ":"JWT"}').toString('base64url')}.${Buffer.from(JSON.stringify(payload)).toString('base64url')}.${Buffer.from('synthetic-ui-signature').toString('base64url')}`;
      return route.fulfill({ headers: corsHeaders, json: { access_token: jwt, refresh_token: 'synthetic-refreshed-session', token_type: 'bearer', expires_in: 3600, user: { ...user, factors: factors() } } });
    }
    return route.abort('blockedbyclient');
  });
  return state;
}
