# Break checkpoint — 13 December 2026

Historical snapshot: the owner requested a break, then explicitly resumed work on 13 December with “COMPELTE EVRY FETAURE PROCEED AND COMEPLTE APP”. Work is active again. The following records the earlier pause, not the latest deployment state; consult PROJECT_STATUS.md and CURRENT_REPORT.md for current evidence. UI approval and scope remain valid.

## Saved state

- Branch: `develop`; `main` remains stable. Existing draft PR #1 remains draft.
- Last completed call fix: `dd073a5` — only a session that explicitly requested/accepted/joined owns background end. Eight browser cases, TypeScript/lint and staged secret scan passed; pushed and remote verified.
- New push-dispatch foundation is saved as a disabled, undeployed component. Its migration, per-device delivery ledger, one-use worker proofs, lease-bound callbacks, expiry/retries, call-alert producer and Edge worker are implemented locally. Notification UI recognizes call updates. This does **not** mean app push is complete.
- Latest checks: full backend **245/245**, including nine dispatch SQL cases; TypeScript/lint pass; Deno worker entrypoint check and both worker-file lint checks pass. HTTP worker integration tests and real PostgreSQL dispatch races are still required before deployment.
- Explicitly disabled controlled calling at closeout. Hosted push-registry metadata confirms push remains disabled. Existing scheduled call cleanup must remain active; do not remove it while revocation retries may be pending.
- New dispatch migration `20261213000100_private_push_dispatch.sql` is **not applied** to development. The worker is **not deployed**, FCM credentials are **not uploaded**, and no push was sent. Twenty-one earlier migrations are applied; reconcile CLI history before any `db push`.
- Owner's unrelated `docs/SUPABASE_VERIFICATION_SETUP.md` modification stays local and untouched.

## Credentials already supplied

Firebase Spark/no billing and FCM V1 were confirmed. Android config is in ignored `google-services.json`; dedicated server JSON is in ignored `.cache/supabase/fcm-service-account.json`. Six structure/project checks and a real OAuth-only authentication probe passed earlier, with zero messages sent. LiveKit Build/free and restricted MapTiler Free configuration are already supplied. Do not ask for keys again or print file contents, keys, JWTs, MFA data or identity evidence. Server FCM key belongs only in Supabase secrets when the worker task needs deployment.

## APK and testing

Existing local APK: `SathChalo-0.1.0-preview-arm64.apk`, 32,911,487 bytes, SHA256 `6D782E3308C5CCC6852111AA3272F607F47BB4CF06861ACB7E764E614EDE050B`. It was verified and launched without Metro on 11 December, using a generated test certificate. It contains the earlier `ff8a9f7` client, **not** the latest session fix or native push. See ANDROID_PREVIEW.md. Do not call it the final release.

Paired synthetic emulator/browser voice reached Connected with remote audio and mute/unmute/end. Video publication was observed for both peers; decoded remote receiving, physical-device quality/latency, native controls, failure/revocation/cap acceptance remain incomplete. No HD/p95 claim.

The original call-test ride was found completed and its pending booking expired. Its four scoped rooms were confirmed absent; preserve history. A fresh ride labelled **Synthetic media library → Synthetic media campus** was subsequently published. No new passenger request was confirmed. `.cache/browser/call-pair.json` still points to the older fixture; do not assume it identifies the fresh ride. Reconcile the fresh fixture through authorized reads/UI and cancel if still open; do not reset completed rides or blindly publish duplicates.

The localhost server was previously recovered using `npm run web:review -- -ClearCache`, but its later availability was not confirmed. Check the actual process/HTTP state before claiming a link is live. Browser sessions are memory-only; do not extract tokens to restore them. Android sessions use SecureStore. No private sign-in or new setup is requested during the break.

## Next work, in order

1. Inspect status/history and preserve the owner guide edit. Review the saved dispatch foundation, add HTTP-handler and actual-SQL race coverage, then create the private scheduler/setup/metadata checks. Validate before applying the additive development migration or deploying.
2. Upload only the required FCM server credential through an ignored local env file/provider secrets, deploy the proof-authenticated worker, configure bounded private scheduling, and verify a zero-send warmup before enabling. Keep no-idle-HTTP behavior and free-tier caps.
3. Add compatible Expo native notifications, explicit user permission, native-secure installation proof, token rotation/account-switch/logout handling and minimal notification taps. Test actual delivery; rebuild the APK after native changes. Keep in-app fallback.
4. Complete required feedback/reporting, minimum moderation/coordinator/system-admin flows and eligible rating aggregates. No stretch work or new paid services.
5. Finish paired decoded video, native/physical/failure/revocation/cap tests, operational retention/quota/history reconciliation, final regression and APK/demo. Report blockers honestly; no release-ready label until critical acceptance passes.

For each completed logical task: review, meaningful tests, documentation, scoped secret scan, Conventional Commit, immediate push and remote verification. Keep PR #1 draft until acceptance and owner review.
