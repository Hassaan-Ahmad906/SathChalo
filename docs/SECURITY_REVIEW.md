# Public repository credential review

## 28 December experience update

Full-history redacted scanning reports no credential findings after reviewing one
exact false positive: the literal public SecureStore preference name and weekly
notification identifier in commit35e67e9, nativePush.native.ts line58. The exact
historical fingerprint is recorded in .gitleaksignore; no file or rule is broadly
excluded. The variable is renamed to describe a preference, not a service key.
Server credentials stay outside source/APK; artifact exclusions are checked again
for beta.14. The owner's unrelated setup-guide working edit remains uncommitted.

## Preserved 4 December review

Reviewed 4 December 2026 (Asia/Karachi), after the owner made the repository public. Visibility was confirmed through GitHub's public API. Branch policy remains `develop` with a draft pull request into `main`.

## Scope and results

- Fetched published refs, then scanned all 20 reachable commits with Gitleaks 8.30.1, including historical changes and both branches. The official Windows release archive was checked against its published SHA-256 before execution. Scanner reports were fully redacted and saved only under ignored `.cache/security/`.
- Reviewed all four initial `generic-api-key` findings: a published commit hash, the appearance preference storage name, documentation naming server-secret types, and the approved Figma file identifier. None is a credential. `.gitleaksignore` records only those exact historical fingerprints; it does not exclude whole files or future findings.
- Independently inspected all 315 unique reachable Git blobs for exact matches to five locally configured values, without displaying their values. Neither private identity encryption/HMAC key appeared. The only matching value was the documented local preview origin, which is not a credential. No configured public Supabase value matched either.
- Checked historical paths for environment files, private-key/keystore files, service-account JSON, private-data folders, identity handoff documents and APKs. None was committed. `.env.example` contains empty public configuration placeholders. Existing branding/font assets are product assets, not identity evidence.
- Confirmed `.env`, the local verification-secret file and the debug APK are ignored. No server-secret value, test-account password or identity document was found in the reviewed repository history.

The scan does not establish that the unfinished app is release ready, replace server authorization tests, inspect other repositories/forks, or prove the absence of every possible secret format. Public app identifiers and publishable keys cannot grant server privileges; private database and Storage access must continue to rely on RLS and server-side authorization.

## Repeat the history scan

Use the official free CLI from [Gitleaks](https://github.com/gitleaks/gitleaks), verify the release archive checksum, and keep reports outside tracked files:

```powershell
git fetch origin --prune
.tools/gitleaks-8.30.1/gitleaks.exe git --log-opts=--all --redact=100 --report-format json --report-path .cache/security/history-redacted.json --no-banner --no-color .
```

Do not add a new ignore entry until its exact finding has been reviewed. If a real credential is ever exposed, revoke/rotate it at its provider first. Deleting a file or making the repository private does not revoke a key already copied. Published history must not be rewritten without explicit authorization.

## DB-10 booking boundary review - 5 December 2026

Reviewed new security-definer RPCs with fixed pg_catalog search_path, server-derived actors, current/departure eligibility after ordered locks, owner-only decisions, composite pickup/driver foreign keys, no self/duplicate active requests and exact-retry conflict rollback. Direct API/service booking/receipt/outbox access and notification writes are denied. Notification reads combine recipient RLS and a minimal column grant; no identity/contact/evidence appears in events. Narrow existing-party cancellation/rejection after expiry only removes access. Backend 146/146, seven real local PostgreSQL races, eight hosted metadata flags and ten anonymous denial checks pass. Hosted test bookings/approvals were not created.

Notification dispatch, participant reconciliation/list UI, trip lifecycle, quota hardening, retention and real-device communication/release checks remain open. This task does not establish release readiness. The concurrency runner uses only synthetic data in a newly created network-isolated tmpfs Docker container and never reads hosted credentials. Staged credential scan results are recorded with the task commit workflow.

RIDE-01 client review (5 December): bounded whitelisted DTOs/mutation payloads, current-account binding, native/web Expo UUIDs, abort/generation lifecycle clearing, explicit confirmations and owner/kind reconciliation without automatic writes. Unit 37/37 and final ride browser 10/10 pass. Native user-prepared approved driver published/cancelled exactly one synthetic ride; aggregate audits confirm zero open test rides. No approval, credential, identity evidence, policy or secret changed. Two-account native booking/media and final release gates remain open.
