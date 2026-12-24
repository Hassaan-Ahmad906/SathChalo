# Authentication audit — 22 December 2026

Scope: tracked application, Supabase policies/functions, setup/configuration,
authentication tests and Git history. The separate owner edit in
SUPABASE_VERIFICATION_SETUP.md is preserved. Initial audit changed no live settings. The owner then explicitly approved only
the existing email-signup switch and audit entry, after confirming the signup OTP
template saved. That exact activation succeeded22 December; public readiness now
shows registration enabled and confirmation required. No SMTP credentials, Google,
MFA, redirects, other settings, users or passwords were changed by the audit.

Latest acceptance: after saving the replacement Reset Password OTP template and
requesting a new email, the owner confirms successful numeric-code recovery,
password update and normal new-password sign-in to Home on the PC preview.
This owner report supersedes the earlier link-template blocker recorded below.
Fresh unused-address signup, rejection of an old app password and physical-phone
OTP/reset are still unverified. The owner performed recovery privately; no code,
password or email content was collected by the agent.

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
  email required, application email admission ON after approval. Public APIs do not prove live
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
   was executed only after explicit owner approval22 December; live readback is ON.
   Do not repeat or change other settings without approval.
7. Verify one synthetic university inbox privately: signup → one received code →
   confirmation → unverified Home; booking/review access must remain restricted.
   Test expired/wrong code, resend, logout/password login and password reset using
   a NEW code. After reset, normal login must require the new password; the old one
   must fail. Never share passwords/codes/email contents/callback URLs in chat.
   Confirm Gmail sent/spam status and server TTL in the dashboard. Templates alone
   do not establish delivery or fix a disabled provider/application gate.

## Evidence and remaining manual acceptance

Unit and browser tests use synthetic providers; database tests are isolated.
Owner-confirmed Gmail numeric reset delivery, code redemption/password update
and new-password Home on the PC preview pass. Fresh unused-address signup,
old-password rejection, deployed TTL/allowlist and phone OTP/reset remain manual
acceptance. Beta.5 has signup OTP but no reset screen; use beta.6 or the current
local source for reset.

Official references checked22 December2026:
- https://supabase.com/docs/guides/auth/auth-email-templates
- https://supabase.com/docs/reference/javascript/auth-verifyotp
- https://supabase.com/docs/guides/auth/passwords

## Modified files and current validation

Recovery: app/reset-password.tsx; src/features/auth/PasswordRecoveryScreen.tsx,
passwordRecovery.ts, SignInScreen.tsx; src/lib/supabase/client.ts. Signup error
handling: src/features/auth/emailSignup.ts. Templates: six .html plus matching
.subject.txt files in supabase/email-templates; supabase/setup/confirm-email.html.
Reviewed activation: supabase/setup/enable-email-signup-approved.sql. Tests:
tests/unit/password-recovery.test.cjs, auth-refresh-race.test.cjs,
auth-email-templates.test.cjs; tests/ui/configured-auth.spec.ts;
supabase/tests/email-auth.test.mjs. app.json/package.json/lock carry beta.6/code7.

131 unit tests pass; full backend319 pass plus updated email/activation4/4.
Initial browser12/14: cold signup timeout and an incorrect null SDK payload
expectation; corrected focused signup/recovery2/2 pass. Existing narrow-phone/
official-Google layout3/3 pass. TypeScript/lint and staged secret scan pass.
Real Gmail numeric reset receipt, password update and new-password login now
pass by owner report on the PC preview. Fresh signup confirmation and physical
phone acceptance remain pending; old-password rejection was not reported.

Updated local Android artifact: SathChalo-0.1.0-beta.6-arm64.apk, code7, source
4008a3e5ae80e12df8b3f2b75fc36de7a8a65dab. Build5m21s;33,776,464 bytes.
SHA256F937FF952F41BAC33A5BAE9D9BB3AC7F16F3FF6F027A044355375155468E9B8A.
Signature/alignment/standalone/permissions/known-key absence and prior certificate
match pass. Now published as the controlled beta.6 prerelease; see
APK_BETA6_HANDOFF.md for final publication evidence. Current
localhost:8083 signup/reset routes return200. Reset delivery/completion now pass
by private owner report; fresh signup and phone OTP/reset remain unverified.

## Live delivery attempt and troubleshooting

Owner reports the confirmation-code form appears but no mail arrives. Read-only
aggregate counters show zero recent accounts, zero email admissions and zero
active reservations. This is consistent with an existing-account generic signup
response, but does not prove the cause. The pinned Auth SDK documents this case
in GoTrueClient.ts signUp: confirmed existing accounts can return an obfuscated
user instead of revealing account existence. Do not disable confirmation or
delete an existing account to bypass it.

- If the address already belongs to a Google/password account, use Sign in. To
  test new signup, use a genuinely unused eligible inbox/authorized alias.
- If the address is new, check Spam/Junk and Supabase Auth logs for the attempt.
  Share only the sanitized error wording/status, never the recipient, password,
  OTP, callback URL or complete log payload. Check authorized sender/app password
  and Gmail sending restrictions privately. No SMTP setting was changed by this
  audit; further live changes require separate approval.
- Code-form appearance alone is not proof of email delivery. Actual receipt,
  confirmation and reset remain unaccepted until the private test succeeds.

Native beta.6/code7 update now installs and restores the existing Home on the
preserved AVD. Screenshot inspected; no data wipe, no new phone OTP test claimed.

Live follow-up: owner confirms the signup address was ALREADY registered via
Google/password. No new signup email is expected from that generic response;
it is not proof of SMTP failure. Owner then confirms a reset EMAIL arrived, but clarified it contains a URL rather
than a numeric code. SMTP transport receipt is confirmed; live Reset Password
template is still link-based. Provided full Token HTML inline and asked the owner
to save it in Reset Password and request a NEW email. Numeric code delivery,
redemption/password login and fresh signup remain unaccepted.
Reset changes the SathChalo/Supabase password, not the Google account password.


Final recovery follow-up22 December: owner saved the replacement templates, then
reported "done succeed" after the requested NEW numeric-email/password-reset and
new-password sign-in test. Record this as owner-confirmed PC acceptance of reset
OTP receipt, redemption/password change and Home access. Earlier link-only email
was a historical failed template check, now superseded for this reset journey.
No assertion is made about old-password rejection, fresh-address signup, exact
live expiry/allowlist settings or physical-phone OTP. No further settings were
changed by the agent; source and existing beta.6 APK are unchanged.


Final beta closeout22 December: full unit131/131, backend320/320 and affected
Auth browser14/14 (3.5m,60-second per-test budget) pass with TypeScript/lint.
The complete browser rerun supersedes earlier partial-run results; no app source
changed. Current pre-release Git history scan113 commits/3.84MB has no findings.
Beta.6/code7 signature/alignment/standalone/known-key checks pass and the public
prerelease tag/source/size/server digest match. Earlier public-file timeouts are
superseded by the complete24 December resumable public download/hash match.
See APK_BETA6_HANDOFF.md for the exact artifact evidence.
Owner clarifies the successful recovery used a Google-origin account. Recovery
sets its SathChalo/Supabase password; the Google password is unchanged and Google
sign-in remains available. This does not grant student/driver/staff approval.
No further live Supabase settings or source changes were required.


24 December follow-up: the owner cannot perform private tests now. Broad133-case
PC coverage plus13/13 affected follow-up resolves six stale-test failures, with
all133 scenarios having passing evidence across the runs. Google callback test
waits are bounded30 seconds; app/auth deadlines and security assertions are
unchanged. Staff-support read mocking and four dark-palette goldens were brought
up to date. Fresh TypeScript/lint and56 live anonymous boundaries pass. No
runtime authentication source, template, sender, redirect, hook, setting or account
was changed. Actual fresh inbox/phone acceptance remains open; prior owner PC
recovery evidence is retained. The existing beta.6 source/artifact remains valid.
