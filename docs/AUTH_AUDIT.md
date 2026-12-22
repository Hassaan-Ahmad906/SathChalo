# Authentication audit — 22 December 2026

Scope: tracked application, Supabase policies/functions, setup/configuration,
authentication tests and Git history. The separate owner edit in
SUPABASE_VERIFICATION_SETUP.md is preserved. No live settings, templates, users,
passwords, SMTP values or admission switches were modified by this audit.

## Actual flows and compatible templates

| Flow | App behavior | Template |
| --- | --- | --- |
| Public university signup | Email/password → inbox code → `verifyOtp` type `email`; campus choice is a hint, not approval | Confirm Signup: `{{ .Token }}` |
| Password login | Existing confirmed/provisioned account and password | No email sent |
| Password reset | New `/reset-password`: email → code plus new password → `verifyOtp` type `recovery` → update password → isolated session logout → normal sign-in | Reset Password: `{{ .Token }}`; requires updated app, absent in beta.5 |
| Google | Exact OAuth PKCE return; opener performs code exchange | No Supabase email template |
| Current-password change | Existing account-support form requires current password | No email reauthentication request |
| Magic-link login | No request/consume UI | Unused; supplied notification-only template |
| Change account email | No update/confirm UI; university/identity change needs review | Unused; supplied notification-only template |
| Email invitation acceptance | Existing staff provisioning uses confirmed account/temporary-password process, not invitation callbacks | Unused; supplied notification-only template |
| Email reauthentication | No nonce entry/request UI; staff TOTP is a separate MFA flow | Unused; supplied notification-only template |

Complete subjects/HTML for all six are in AUTH_EMAIL_TEMPLATES.md and individual
files under `supabase/email-templates/`. Only the first two are active workflows.
The four unused notices deliberately contain no code or clickable confirmation
URL. Do not trigger them or claim they implement those actions. No new magic-link,
email-change, invitation or reauthentication feature was added unnecessarily.

`{{ .ConfirmationURL }}` is not compatible with the app's email confirmation/reset
screens. Automatic URL session detection is disabled and `/auth/callback` is owned
by an initiating Google PKCE browser attempt. Do not send email links to that route.
OTP avoids mail scanners consuming links and device-localhost fallbacks.

## Security and corrections

- Public signup/Google validate full `.edu.pk` DNS boundaries; `fakeedu.pk` and
  `uni.edu.pk.evil.test` fail. Server admission/access-token hooks enforce the
  university policy and trusted confirmation on newly registered email accounts.
  Explicitly provisioned legacy staff/test accounts remain an authorized exception
  to the signup domain rule; imposing the rule on every login would break staff.
- Authenticated Home is allowed while unverified. RLS/RPC current student, driver,
  vehicle, campus and staff-MFA guards still protect rides, private chat/media,
  reviews and privileged actions. Email confirmation never approves enrollment.
- Signup resends use type `signup`; the UI waits60 seconds. OTP syntax is bounded;
  expiry, one-time use and provider rate limits are server-authoritative. An expired
  code gives a clear invalid/expired response. Partial verification sessions now
  clear before failure. No client timer claims to extend server validity.
- Password recovery was missing. Its new client is non-persisted, has a distinct
  storage key, never uses SecureStore, does not replace the main session, and logs
  out/disposes after success or failure. It cannot auto-open the portal or grant
  staff MFA. Passwords and codes are cleared from UI state after attempts.
- No `localhost:3000` is hardcoded in tracked app/auth configuration. The only
  supported real PC review origin is `http://localhost:8083`; native Google return
  is `sathchalo://auth/callback`, scheme/package match app.json. The test-only
  `http://127.0.0.1:8092` origin belongs to isolated browser mocks.
- Read-only public settings confirm password/Google providers enabled, Confirm
  email required, application email admission OFF. Public APIs do not prove live
  Site URL/redirect allowlist, SMTP secret configuration, templates, exact OTP TTL
  or actual delivery; those require private dashboard/inbox verification.
- Git history credential scan:110 commits/3.78MB, no findings. Existing `.env`, FCM
  service account and LiveKit secret files are ignored; environment-name audit
  finds no public SMTP/password/secret/service-role variable. This is evidence,
  not a claim to have verified every external dashboard or unknown secret.

## Exact dashboard configuration (manual; not applied)

1. Select the existing development Supabase Free project. Keep Gmail Custom SMTP
   as privately configured. Sender email must match the authorized mailbox; sender
   name SathChalo. No SMTP password goes in Expo, `.env`, Git or chat.
2. Authentication → Sign In / Providers → Email: keep Email and **Confirm email ON**.
   Recommended beta OTP length6, expiration600 seconds (10 minutes), resend interval
   at least60 seconds. These are proposed settings, not measured current values.
   Retain conservative provider/account/IP rate limits; do not enable billing.
3. Authentication → Email Templates: copy the exact subject and complete HTML from
   `confirm-signup` into Confirm Signup. Copy `reset-password` into Reset Password
   only when the updated app is installed. Both must contain `{{ .Token }}`.
   The other four files are safe unused notices; leave their flows unused.
4. Authentication → URL Configuration: academic PC Site URL `http://localhost:8083`,
   not `http://localhost:3000`. This PC URL is not a public/mobile landing page.
   Redirect URLs must include exactly `sathchalo://auth/callback` and
   `http://localhost:8083/auth/callback`. Preserve any other reviewed required URL;
   do not add broad wildcards or LAN addresses. Mobile Google must return to the
   explicit custom scheme, never fall back to the PC Site URL. OTP emails use no
   redirect at all. Future real hosting needs its own reviewed HTTPS URL.
5. Keep Google enabled, its Web client and nonce/email checks intact; Google Cloud
   authorized redirect is Supabase's displayed HTTPS `/auth/v1/callback` URL, not
   localhost or the custom app scheme. Keep the existing two PostgreSQL hook names:
   `public.before_university_google_user_created` and
   `public.university_google_access_token`. No hook replacement is needed.
6. After templates/redirects are privately confirmed, explicitly approve the
   narrowly scoped activation in `supabase/setup/enable-email-signup-approved.sql`.
   It changes only the application signup switch and records an audit entry. It
   has NOT been executed. SMTP setup alone does not change this switch.
7. Verify one synthetic university inbox privately: signup → one received code →
   confirmation → unverified Home; booking/review access must remain restricted.
   Test expired/wrong code, resend, logout/password login and password reset using
   a NEW code. After reset, normal login must require the new password; the old one
   must fail. Never share passwords/codes/email contents/callback URLs in chat.
   Confirm Gmail sent/spam status and server TTL in the dashboard. Templates alone
   do not establish delivery or fix a disabled provider/application gate.

## Evidence and remaining manual acceptance

Unit and browser tests use synthetic providers; database tests are isolated.
Actual Gmail delivery, deployed TTL/allowlist/templates and phone OTP/reset are
not claimed passed. They require owner approval/private interaction. Beta.5 has
signup OTP but no reset screen; use the updated local source/new APK for reset.

Official references checked22 December2026:
- https://supabase.com/docs/guides/auth/auth-email-templates
- https://supabase.com/docs/reference/javascript/auth-verifyotp
- https://supabase.com/docs/guides/auth/passwords
