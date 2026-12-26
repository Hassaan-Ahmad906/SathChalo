import { expect, type Page, type Route } from '@playwright/test';

export const email = 'student.demo@example.edu';
export const password = 'synthetic-temporary-password';
export const user = {
  id: '11111111-2222-4333-8444-555555555555', aud: 'authenticated', role: 'authenticated', email,
  email_confirmed_at: '2026-12-01T00:00:00Z', created_at: '2026-12-01T00:00:00Z',
  app_metadata: { provider: 'email', providers: ['email'] },
  user_metadata: { student_verified: true, role: 'system_admin' },
};
// Valid JWT encoding for client parsing; this synthetic signature grants no server access.
export const fakeJwt = `${Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url')}.${Buffer.from(JSON.stringify({ sub: user.id, exp: Math.floor(Date.now() / 1000) + 3600, role: 'authenticated', aal: 'aal1' })).toString('base64url')}.${Buffer.from('synthetic-signature-not-valid').toString('base64url')}`;
export const corsHeaders = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'GET,POST,PUT,PATCH,OPTIONS' };
export async function mockProvider(page: Page, options: { reject?: boolean; offlineLogout?: boolean; calls?: boolean; notifications?: boolean } = {}, rest?: (route: Route) => Promise<unknown>) {
  const requests = { passwordChanges: 0, signIns: 0 };
  await page.route('https://**/*', async (route) => {
    const request = route.request(), url = new URL(request.url());
    if (url.hostname !== 'sathchalo-browser-test.supabase.co') return route.abort('blockedbyclient');
    const headers = corsHeaders;
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
    if (url.pathname.endsWith('/token')) {
      requests.signIns += 1;
      expect(request.postDataJSON()).toMatchObject({ email, password });
      return route.fulfill({ status: options.reject ? 400 : 200, headers, json: options.reject ? { code: 'invalid_credentials', msg: 'Invalid login credentials' } : {
        access_token: fakeJwt, refresh_token: 'synthetic-refresh-token-not-real', token_type: 'bearer', expires_in: 3600, user,
      } });
    }
    if (url.pathname.endsWith('/user')) {
      if (request.method() === 'PUT') {
        requests.passwordChanges += 1;
        expect(request.postDataJSON()).toMatchObject({ password: 'new-synthetic-long-password', current_password: password });
      }
      return route.fulfill({ status: 200, headers, json: user });
    }
    if (url.pathname.endsWith('/logout')) {
      if (options.offlineLogout) return route.abort('internetdisconnected');
      return route.fulfill({ status: 204, headers });
    }
    if (!options.notifications && url.pathname.endsWith('/list_my_notifications')) return route.fulfill({ headers, json: { items: [], unread: 0, hasMore: false } });
    if (!options.calls && url.pathname.endsWith('/list_my_calls')) return route.fulfill({ headers, json: [] });
    if (!options.calls && url.pathname.endsWith('/get_call_setup')) return route.fulfill({ headers, json: { canTry: false } });
    if (!rest && url.pathname.endsWith('/get_my_verification_support')) return route.fulfill({ headers, json: { campusName: null, universityName: null, contacts: [] } });
    if ((url.pathname.startsWith('/rest/v1/') || ['/functions/v1/map-services','/functions/v1/shared-trip-route'].includes(url.pathname)) && rest) return rest(route);
    if (request.method() === 'GET' && ['/rest/v1/profiles', '/rest/v1/staff_assignments'].includes(url.pathname)) return route.fulfill({ headers, json: [] });
    return route.abort('blockedbyclient');
  });
  return requests;
}
export async function signIn(page: Page) {
  await page.goto('/sign-in');
  await page.getByLabel('Account email', { exact: true }).fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
}
