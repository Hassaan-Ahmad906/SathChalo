# University Google sign-in and beta setup

Requested 15 December 2026. Google accounts must have an email ending in
`.edu.pk`, including valid subdomains. This is an account eligibility rule;
student enrollment, identity/address, driver and vehicle review remain separate.
It does not imply every .edu.pk institution endorses the application.

Use the existing free Firebase/Google Cloud and Supabase development projects.
No billing, new paid API, SMS or custom domain is required. No OAuth client
secret belongs in Expo, `.env`, GitHub, screenshots or chat.

App entry: Get started opens `/sign-up` (Create account); I have an account
opens `/sign-in`. Registration uses Continue with Google and the existing
university-domain policy. A first eligible Google authorization creates the
account; an existing Google identity returns to its account. Both paths open
Home without granting student, driver or staff approval. Password sign-in is
for provisioned accounts. This UI correction needs no new hooks or redirects;
the OAuth return remains `/auth/callback`.

## Google Cloud

1. Open https://console.cloud.google.com/ and select the existing Firebase
   project in the project selector at the top.
2. Open Google Auth Platform (https://console.cloud.google.com/auth/overview).
   Choose Get started if shown; otherwise use Branding, Audience, Data Access
   and Clients in its navigation.
3. Branding: app name SathChalo; choose your support email and enter a developer
   contact email. A logo is optional for the controlled beta.
4. Audience: External, because universities use different Google organizations.
   Keep publishing status Testing. Do not choose Internal unless intentionally
   limiting the app to your own Google Workspace organization.
5. Add your university Google account under Test users. Enter the address
   privately in Google Cloud. Test users still face the server's .edu.pk rule.
6. Data Access: basic scopes only: openid,
   https://www.googleapis.com/auth/userinfo.email and
   https://www.googleapis.com/auth/userinfo.profile. No Drive, Gmail, contacts,
   offline access or sensitive scopes.
7. In Supabase Authentication > Sign In / Providers > Google, copy the exact
   Callback URL displayed for this project. It looks like
   https://YOUR_PROJECT_REF.supabase.co/auth/v1/callback.
8. Google Auth Platform > Clients > Create client > Web application. Name it
   SathChalo Supabase. Under Authorized redirect URIs add that exact Supabase
   callback. Leave Authorized JavaScript origins empty for this server flow.
9. Create the client. Copy its client ID and secret directly to Supabase's
   Google provider form. Keep Skip nonce checks OFF. Keep the provider disabled
   until the hooks below are installed and activated. If the form requires
   enabling to save, finish the hooks first, then save the provider settings.

This system-browser/PKCE flow uses a Web application client for Android and the
PC review. It does not require an Android OAuth client or a SHA fingerprint.
Firebase FCM configuration is separate; do not replace its service-account JSON.

## Supabase policy and redirects

The agent applies reviewed migration 20261215000100 to development and verifies
its private permissions. It creates disabled-by-default admission, strict suffix
validation and two private PostgreSQL Auth hooks. It grants no app approval.

1. Authentication > Hooks > Add hook > Before User Created. Choose PostgreSQL
   function public.before_university_google_user_created and enable/save.
2. Add Custom Access Token hook, PostgreSQL function
   public.university_google_access_token, and enable/save. This protects existing
   Google accounts, linked identities and OAuth refresh after MFA too. If a
   different hook already exists, stop and report it; do not overwrite it.
3. Authentication > URL Configuration > Redirect URLs: add exactly
   sathchalo://auth/callback and http://localhost:8083/auth/callback. Retain
   existing required entries. Do not use a broad wildcard or a public LAN URL.
4. Authentication > Sign In / Providers: allow new user signup for Google.
   Keep existing password sign-in enabled for reviewer/provisioned accounts.
   The before-create hook rejects public password/phone/anonymous signup.
   Existing staff-provisioned password/TOTP accounts remain usable; authorized
   Auth Admin createUser is distinct from public signup. No public signup form
   or automatic staff assignment is added.
5. Enable the Google provider with the Web client values; keep Skip nonce checks
   and Skip email verification OFF wherever those options are shown.
6. Confirm the two hook names, exact redirects and provider are saved. No secret
   values are needed in chat. The agent then enables the application gate in
   the development database after verification; do not bypass a missing hook.

The native PKCE verifier uses SecureStore. The PC's auth session remains in
memory; the browser helper uses temporary redirect state, never persistent
access/refresh tokens. A callback without the initiating attempt cannot sign in.

## Acceptance and beta

Sign in privately using an allowed test university Google account. Successful
authentication opens Home; new users remain unverified and apply in Requests.
Then verify a personal Google account is denied, cancellation is recoverable,
and a fresh launch restores the native university session securely. Never
share credentials, OAuth callback codes or Google consent screenshots.

The controlled beta is a test-signed installable APK, not store publication or
unrestricted institutional deployment. Google Testing audience limits still
apply. Publish a beta only with the exact built source/checksum, test evidence
and known physical media/HD/performance limitations in its release notes.
Keep main stable and the existing PR draft until release acceptance is approved.

Official references checked 15 December 2026:

- https://supabase.com/docs/guides/auth/social-sign-in/auth-google
- https://supabase.com/docs/guides/auth/auth-hooks/before-user-created-hook
- https://supabase.com/docs/guides/auth/auth-hooks/custom-access-token-hook
- https://docs.expo.dev/versions/latest/sdk/webbrowser/

Android beta.4 adds expo-crypto58.0.9 for missing native PKCE randomness and
SHA-256 operations before Supabase initialization. Rebuild/install the APK;
restarting Metro cannot update native modules in a standalone beta. Browser
WebCrypto is preserved. The provider and server university policy are unchanged.
