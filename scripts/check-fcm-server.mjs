// Local operator check only. Reads ignored server configuration, authenticates
// with Google's fixed OAuth endpoint, prints booleans and never sends a push.
import { readFileSync } from 'node:fs';
import { createFcmSender } from '../supabase/functions/_shared/fcm-sender.mjs';
try {
  const read = path => JSON.parse(readFileSync(path, 'utf8').replace(/^\uFEFF/, ''));
  const account = read('.cache/supabase/fcm-service-account.json'), android = read('google-services.json');
  if (account.project_id !== android.project_info.project_id
    || !android.client.some(client => client.client_info.android_client_info.package_name === 'pk.edu.sathchalo.app')) throw new Error();
  const sender = createFcmSender({ serviceAccount: account, fetcher: (url, init) => {
    if (url !== 'https://oauth2.googleapis.com/token') throw new Error();
    return fetch(url, init);
  } });
  await sender.authorize();
  console.log(JSON.stringify({ projectMatches: true, googleOauthAuthenticated: true, fcmMessagesSent: 0, credentialValuesPrinted: false }));
} catch {
  console.error('FCM server check failed; private response and credential contents suppressed.'); process.exitCode = 1;
}
