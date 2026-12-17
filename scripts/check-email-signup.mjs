// Read-only public readiness; sends no email and creates no account.
const base = process.env.EXPO_PUBLIC_SUPABASE_URL, apikey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
try {
  const settings = await fetch(base + '/auth/v1/settings', { headers: { apikey }, signal: AbortSignal.timeout(15000) });
  const gate = await fetch(base + '/rest/v1/rpc/get_email_sign_up_setup', { method: 'POST', headers: { apikey, 'Content-Type': 'application/json' }, body: '{}', signal: AbortSignal.timeout(15000) });
  if (!settings.ok || !gate.ok) throw Error();
  const s = await settings.json(), g = await gate.json();
  console.log(JSON.stringify({ readOnly: true, emailProviderEnabled: s.external?.email === true, confirmationRequired: s.mailer_autoconfirm === false,
    registrationEnabled: g.enabled === true, universitySuffixConfigured: g.emailSuffix === '.edu.pk', emailsSent: 0, accountsCreated: 0, smtpDeliveryVerified: false }));
} catch { console.error('Email readiness could not be checked. No configuration values printed.'); process.exitCode = 1; }
