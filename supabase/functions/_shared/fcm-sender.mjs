// Server-only FCM HTTP v1 transport. Never import this module into the app.
// Tokens, assertions, service-account details and provider responses stay private.
const tokenEndpoint = 'https://oauth2.googleapis.com/token';
const scope = 'https://www.googleapis.com/auth/firebase.messaging';
const tokenPattern = /^[A-Za-z0-9_:/+=.-]{32,4096}$/;
const unavailable = () => new Error('Push authorization is unavailable.');
const base64 = bytes => btoa(String.fromCharCode(...bytes));
const base64url = bytes => base64(bytes).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
const json64 = value => base64url(new TextEncoder().encode(JSON.stringify(value)));

async function jsonBody(response) {
  if (!response.body || Number(response.headers.get('content-length') ?? 0) > 65536) throw unavailable();
  const reader = response.body.getReader(), chunks = []; let size = 0;
  try {
    while (true) {
      const { value, done } = await reader.read(); if (done) break;
      size += value.byteLength; if (size > 65536) throw unavailable(); chunks.push(value);
    }
    const bytes = new Uint8Array(size); let at = 0;
    for (const chunk of chunks) { bytes.set(chunk, at); at += chunk.byteLength; }
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch { throw unavailable(); }
  finally { await reader.cancel().catch(() => {}); reader.releaseLock(); }
}

export function createFcmSender({ serviceAccount, fetcher = fetch, now = Date.now, cryptoApi = crypto }) {
  const account = serviceAccount;
  if (!account || account.type !== 'service_account' || typeof account.project_id !== 'string'
    || !/^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(account.project_id)
    || typeof account.client_email !== 'string' || account.client_email.length > 254
    || !/^[a-z0-9-]+@[a-z0-9-]+\.iam\.gserviceaccount\.com$/.test(account.client_email)
    || !account.client_email.endsWith('@' + account.project_id + '.iam.gserviceaccount.com')
    || account.token_uri !== tokenEndpoint || typeof account.private_key !== 'string'
    || account.private_key.length > 8192 || !/^-----BEGIN PRIVATE KEY-----\r?\n[A-Za-z0-9+/=\r\n]+-----END PRIVATE KEY-----\r?\n?$/.test(account.private_key)) throw unavailable();
  const sendEndpoint = 'https://fcm.googleapis.com/v1/projects/' + account.project_id + '/messages:send';
  let keyPromise, cached = null;
  async function accessToken() {
    if (cached && cached.until > now() + 60000) return cached.token;
    try {
      if (!keyPromise) {
        const text = account.private_key.replace(/-----[^\r\n]+-----|\s/g, '');
        const bytes = Uint8Array.from(atob(text), char => char.charCodeAt(0));
        keyPromise = cryptoApi.subtle.importKey('pkcs8', bytes,
          { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
      }
      const stamp = Math.floor(now() / 1000);
      const input = json64({ alg: 'RS256', typ: 'JWT' }) + '.' + json64({
        iss: account.client_email, scope, aud: tokenEndpoint, iat: stamp, exp: stamp + 3600,
      });
      const signature = new Uint8Array(await cryptoApi.subtle.sign('RSASSA-PKCS1-v1_5', await keyPromise, new TextEncoder().encode(input)));
      const response = await fetcher(tokenEndpoint, { method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: input + '.' + base64url(signature) }),
        signal: AbortSignal.timeout(5000), redirect: 'error' });
      if (!response.ok) throw unavailable();
      const result = await jsonBody(response);
      if (typeof result.access_token !== 'string' || result.access_token.length > 8192 || !/^[A-Za-z0-9._~+/-]{32,8192}=*$/.test(result.access_token)
        || result.token_type !== 'Bearer' || !Number.isInteger(result.expires_in) || result.expires_in < 120 || result.expires_in > 3600) throw unavailable();
      cached = { token: result.access_token, until: now() + result.expires_in * 1000 };
      return cached.token;
    } catch { cached = null; throw unavailable(); }
  }
  return {
    // Lets the operator validate server credentials without sending a message.
    authorize: async () => { await accessToken(); },
    send: async (token, { urgent = false, ttl = 60 } = {}) => {
      if (typeof token !== 'string' || !tokenPattern.test(token) || typeof urgent !== 'boolean'
        || !Number.isInteger(ttl) || ttl < 1 || ttl > 60 || (urgent && ttl > 15)) throw new Error('Invalid push delivery.');
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const bearer = await accessToken();
          const response = await fetcher(sendEndpoint, { method: 'POST',
            headers: { authorization: 'Bearer ' + bearer, 'content-type': 'application/json' },
            body: JSON.stringify({ message: { token,
              notification: { title: urgent ? 'SathChalo call' : 'SathChalo', body: urgent ? 'Incoming call. Open SathChalo to answer.' : 'You have new activity. Open SathChalo to view it.' },
              data: { kind: 'refresh' },
              android: { priority: 'HIGH', ttl: ttl + 's', collapse_key: urgent ? 'sathchalo-calls' : 'sathchalo-updates', restricted_package_name: 'pk.edu.sathchalo.app',
                notification: { channel_id: urgent ? 'calls-v2' : 'activity-v2', tag: urgent ? 'sathchalo-calls' : 'sathchalo-updates', visibility: 'PRIVATE', sound: 'default', color: '#087F6D', notification_priority: urgent ? 'PRIORITY_MAX' : 'PRIORITY_HIGH' } },
            } }), signal: AbortSignal.timeout(4000), redirect: 'error' });
          if (response.status === 401 && attempt === 0) { cached = null; await response.body?.cancel(); continue; }
          const result = await jsonBody(response);
          const prefix = 'projects/' + account.project_id + '/messages/';
          if (response.ok && typeof result.name === 'string' && result.name.length > prefix.length && result.name.length < 512
            && result.name.startsWith(prefix)) return 'sent';
          if (response.status === 404 && Array.isArray(result?.error?.details)
            && result.error.details.some(detail => detail?.['@type'] === 'type.googleapis.com/google.firebase.fcm.v1.FcmError'
              && detail.errorCode === 'UNREGISTERED')) return 'unregistered';
          return 'retry';
        } catch { return 'retry'; }
      }
      return 'retry';
    },
  };
}
