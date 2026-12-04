# SathChalo project status

Last updated: 5 December 2026 (Asia/Karachi).

## Current phase

PHASE 2 — DEVELOPMENT AUTHORIZED. Native authentication/portal and private student verification/review work; driver mobile onboarding/review and core ride features remain next. The 4 December user amendment makes Home the default signed-in destination and moves applications into Requests.

Latest approved scope and remaining-time changes are recorded in [SCOPE_UPDATES.md](SCOPE_UPDATES.md). Target universities across Pakistan; PUCIT is a sample/team institution. Dark/system appearance is required. Preserve Figma spacing in code; center caller identity.

## UI approval record

- User approval: `sure design is approved startdvelopemnt`
- This is an unambiguous approval to begin development under MASTER_PROMPT.md.
- Approval date: 30 November 2026 (Asia/Karachi).
- Approved design revision: SathChalo V1.0, 145 editable mobile frames.
- Figma file: https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv
- Review guide: https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=22-106
- App canvas: page `2:53`; foundations `0:1`; review/coverage `2:54`.
- V1.0 is the design handoff revision, not a named Figma history checkpoint.
- Approved scope remains V4.0: FR-01–09, FR-12, AI-01 and AI-04. Vehicle evidence is included. User profile-photo uploads have not been approved or added; initials remain the approved avatar design.

## Completed

- Read the four original handoff documents completely during Phase 1.
- Created and reviewed the editable Figma design and prototype.
- Received explicit user approval to start Phase 2.
- Inspected the workspace without overwriting existing files.
- Confirmed no Git repository exists at the workspace root or handoff folder.

## Initial environment evidence

- Windows PowerShell workspace; Git 2.52.0.windows.1.
- Node.js 24.11.1 and npm 11.19.1 available.
- Java 26.0.2.1 available; JAVA_HOME is configured.
- Git Credential Manager is configured; authentication to the intended repository is not yet tested.
- GitHub CLI is not on PATH.
- Android Studio and Android SDK were not found in the inspected standard locations. adb and Gradle are not on PATH; Android SDK environment variables are unset.
- Android native build, device availability and compatible JDK are not yet verified.

## In progress / inputs needed

- UI-04: implemented icon appearance control, centered targets, concise copy, form surfaces, hidden scrollbar indicators and a padded app mark. All 15 distinct UI scenarios passed across the final main run and focused branding/control rerun; auth 4/4, unit 4/4, TypeScript/lint/web export pass. Production dependency audit: zero vulnerabilities. Browser light/dark and 320/393 px screenshots reviewed; installed Android appearance remains unverified. See TEST_REPORT.md for exact runs. This supersedes historical UI-02 visible-indicator guidance.
- UI-05 aligned the sign-in verification note with its help row and kept account identity, password fields and feedback aligned within their cards. Shared body and label text use 15 px. Targeted entry/support checks passed 11/11, the configured auth suite passed 4/4, and the updated alignment assertions passed in a focused rerun. TypeScript and lint passed.
- User confirmed the synthetic test account is ready; its password stays private and is entered directly into the preview. Android Studio's initial setup is now complete; the user explicitly requested native testing setup.

- UI-03: implemented Figma-based spacing, full-size headings/artwork, official Google artwork/typeface, Light/Dark/System appearance and a centered voice-call design review. TypeScript/lint pass; 11/11 Chrome scenarios pass in 35.9 seconds. Preference persists in browser; native preference persistence and native runtime appearance are unverified. The development-only call review does not connect media or authorize a user.
- Figma follow-up: five voice-call states now center caller identity; existing 16 px spacing and prototype links retained. Semantic Dark mode added, with a dedicated on-brand contrast token and editable sign-in reference 56:202. Existing light screens retain their spacing.
- AUTH-01a: provisioned-password sign-in, account support, current/new-password change and local sign-out implemented with exact Supabase SDK 2.120.0. Native session storage is SecureStore; browser session tokens remain in memory. Restored accounts are checked with the auth server; no metadata grants student/driver/staff privileges. A prebuild guard rejects private keys from the public configuration. No university profile, review submission or approval has been implemented yet.
- Supabase: the configured password provider is enabled and Google is disabled. Provider-contract tests use an intercepted synthetic server. Native password sign-in against the user's configured project was observed with the synthetic account. Live password change and server-side password settings remain unverified.
- ENV-01b toolchain setup verified with Android Studio 2026.2.2, Platform-Tools 37.0.3, platform android-37.0, Build-Tools 37.0.0, NDK 27.1.12297006, CMake 3.22.1, Gradle 9.4.1 and checksum-verified Microsoft JDK 17.0.21.1+2. The Medium_Phone_API_37.0 AVD boots with WHPX acceleration.
- ENV-01c native launch verified. `npm.cmd run android:windows -- -Mode Build` generated the x86_64 debug APK. Its signature verified, installation succeeded, and ADB forwarded Metro port 8084. The emulator rendered welcome and sign-in, and the Appearance control switched between Dark and Light. Android Studio opened the generated project. The user's synthetic account successfully signed in against configured Supabase and reached Account support on the emulator. Phone testing requires an authorized ADB connection and a build for its ABI.
- Windows commands: android:check verifies Java/ADB; android:windows builds/runs using port 8084; android:studio opens the generated android project with local Java configuration. Studio opening triggered concurrent sync and a build-logic lock timeout; its identified sync daemon was stopped, and generated daemon criteria were aligned to Java 17 before retrying. Keep IDE sync and terminal build sequential. The browser preview on 8083 is temporarily paused for memory; idle Docker Desktop was stopped only after confirming zero running containers.
- DB-01 completed locally. The first migration defines the active university/campus directory, profile drafts, scoped staff assignments and audit table. Six local PostgreSQL policy tests passed, including campus pairing, owner isolation and denial of client approval or role assignment. This migration has not been applied to hosted Supabase. Private student verification, evidence uploads and review actions remain open.
- DB-02 completed locally. The second migration adds owner-only request status, a private identity table for ciphertext and a keyed digest, a private evidence bucket, and a server-only transaction that checks required files, marks an eligible profile pending and writes an audit event. All ten database tests pass across both migrations. Hosted deployment, encryption/upload service, document review and student onboarding UI remain open.
- VER-01a server helper completed locally. It validates consent, formats CNIC and mobile inputs, and encrypts the private payload with AES-GCM. A separate HMAC key provides duplicate CNIC detection. Four crypto and validation tests pass alongside the ten SQL tests. The helper has no mobile import or hosted deployment.

- BASE-01: completed and pushed as 254408e6c0e5209c1409c565d7d9c333a9c099bd; baseline documentation, source/configuration review and ignore checks passed.
- GIT-01: user explicitly authorized a new repository; created https://github.com/Hassaan-Ahmad906/SathChalo and confirmed private visibility. Existing Git Credential Manager authentication succeeded without exposing credentials.
- Branch policy: use the proposed develop branch with pull requests into main; no different preference was supplied.
- ENV-01: official docs and live npm registry checked; selected Expo 58.1.0, React Native 0.88.1, React 19.3.0 and TypeScript 6.0.3. Android project generation now passes. JDK/SDK download attempts remained incomplete; toolchain installation, compilation and emulator execution are still outstanding.
- ENV-01a: generated Android configuration reviewed. Disabled automatic app backup, explicitly removed legacy external-storage permissions and installed compatible expo-system-ui 58.0.7 for the approved light appearance. Regeneration confirms allowBackup=false, both permission-removal entries, adjustResize and light UI resource. TypeScript/lint pass, Expo Doctor 20/20; dependency install audit reports zero vulnerabilities. These checks do not prove a compiled/installed Android build.
- APP-01a: Expo workspace and approved welcome/sign-in entry UI validated. Exact dependencies locked; six local Figma SVGs and local product fonts; typecheck/lint/web export pass; Expo Doctor 20/20; Chrome UI 5/5. Sign-in stays unavailable until backend integration; no local verified-session shortcut exists.
- UI-02: user requested compact screens with purposeful scrolling. Welcome/sign-in now adapt spacing, heading and illustration size for short/narrow windows. Primary actions remain outside the scrolling content. Content scrolls with an indicator only when it overflows. TypeScript/lint and all seven Chrome checks passed, including no vertical overflow at 320 × 640 and accessible fields/actions at a simulated keyboard-sized 320 × 420 viewport. Native keyboard and system text scaling still require Android checks.
- Compact layout guidance and the approval record were updated in the Figma review guide (`22:106`), with editable Inter/Manrope text, retained component instances and no image fills. The existing 393 × 852 reference frames were retained.
- Dependency remediation: scoped patched minimatch override clears the original three moderate audit entries; current npm audit reports zero. Expo's actual Android fingerprint API still succeeds. ESLint 9 is pinned for the Expo React plugin's declared compatibility; its maintenance limitation is documented.
- User plans to test on this PC. Set up an Android emulator; two-physical-phone media measurements remain unavailable and must not be claimed as passed.

## Commits and remote status

Remote: https://github.com/Hassaan-Ahmad906/SathChalo.git.

- BASE-01: 254408e6c0e5209c1409c565d7d9c333a9c099bd pushed to initial main/develop; both remote SHAs verified.
- APP-01a: 3f3386386c76cd9c02f629f3e686a57514c9cf4d committed and pushed to develop; remote SHA verified; working tree was clean.
- Draft PR #1 confirmed open: https://github.com/Hassaan-Ahmad906/SathChalo/pull/1 (develop → main). It is not merged. Keep it draft while native feasibility and remaining integrations are outstanding.
- This documentation update records those confirmed external results. Its final SHA is available through git log and must also be pushed before handoff.
- UI-02: 337ce8e182028d1e0b11eda5fda08bdde33072b6 pushed to develop; remote SHA verified. Main remains at the stable baseline and PR #1 remains draft.
- UI-03: bcecb11f8ba866fddcd16fb7bbf2ddf1db8295ad pushed to develop; remote SHA verified.
- AUTH-01a: 9f4fe2198e4b68f7e33abb27ae08cca372a8dffc pushed to develop; remote SHA verified.
- UI-04: b5361db9032ba90acb46197fe2cc625555446d3b pushed to develop; remote SHA verified. Draft PR #1 title/body were refreshed for the actual current UI/auth scope.
- ENV-01b: f7f607424a0b0bd077fa68547db92642973a20c6 pushed to develop and remote SHA verified. This commit records the toolchain and emulator boot checks.
- DB-01: cb464bf2a7b240ab1dc30d97c9cca9e4d81e4665 pushed to develop and remote SHA verified. Six local PostgreSQL policy tests passed.
- ENV-01c: e37d7b4a2d25a66dc5252508d5ff56330e8dfd02 pushed to develop and remote SHA verified. Installed emulator launch and synthetic sign-in confirmed.
- UI-05: 345927938fd1a78647def5095ca38bbc945ef47d pushed to develop and remote SHA verified. Metro remains running with the UI updates.
- DB-02: 095d33fdd558df49e07d7fa211415457339a38b6 pushed to develop and remote SHA verified. Ten local SQL tests passed.
- ENV-01a configuration commit: see `git log` for its final SHA; push and remote verification are required before reporting this slice complete.

Browser preview was verified after UI-04 and is currently paused to free memory for Android setup. Use npm.cmd run web -- --port 8083 to restart it. Native Metro uses port 8084. These are local development processes, not hosted deployment or unattended monitoring. The call-layout review path is /design-review/voice-call in development builds only.

## Next task

Native student submission and cache cleanup pass. Staff TOTP, student review UI and backend are implemented. The owner completed real reviewer TOTP setup; authorized queue/application/document access and private-view expiry clearing now pass on the emulator. No live student decision has been made. The real client/server decision contract and signed TOTP format were corrected; backend 115/115, unit 20/20 and thirteen hosted public checks pass. See CURRENT_REPORT.md and the INT-01 evidence below for browser runs and remaining work. Driver upload and scoped decision SQL are deployed; the driver private-viewer/decision API is deployed; its mobile screens remain next, followed by rides. Hosted reconciliation/retention remain open. Authentication or a pending submission grants no ride/communication privilege.

## VER-01b Upload admission — 1 December 2026

Local migration 20261201000300 adds server-generated upload IDs, account locking, a one-minute cooldown, five attempts/hour and five-minute expiry. Abort/finalize serialize with profile locks; cleanup is denied after submission, including when the HTTP caller did not receive its commit response. All 17 local database/crypto scenarios pass. Not applied to hosted Supabase. Next: authenticated HTTP endpoint, byte validation and safe Storage upload.

## VER-01c Authenticated evidence endpoint — 1 December 2026

The Edge endpoint verifies bearer tokens online with getUser, derives the account ID on the server, accepts bounded multipart input, requires consent and all applicable document sides, encrypts identity, admits a server-owned upload, validates real JPEG/PNG contents, removes metadata and uploads only to the private bucket. Safe abort authorization precedes cleanup; ambiguous commits retain evidence. Errors expose no duplicate-identity detail. Exact function dependencies have an isolated Deno configuration and integrity lock. A key preparation script writes only to ignored local storage, never prints values and preserves existing keys.

Local validation: 27 database/crypto/image/HTTP scenarios passed under Node; the ten image/HTTP scenarios also passed under Deno 2.9.6. Edge entrypoint type check and server lint passed after correcting an inferred origin-list type and moving imports into the function configuration. App TypeScript/lint and four auth boundary tests passed. Dependency audit: zero vulnerabilities. Hosted performance, live policies/Storage, reconciliation/30-day retention, staff review and mobile onboarding remain open. VER-01b was pushed as 406323c12f13bb12f44c1682e31360257f88275d.

## APP-02a Student profile drafts — 1 December 2026

Added the Student verification entry point and authenticated profile screen based on approved A05 (4:277). It preserves shared spacing, readable fields, hidden scrollbar indicators, light/dark appearance and centered controls. University/campus selection is searchable and driven by the active directory across Pakistan. Owners can create/update only basic draft/rejected fields; submitted profiles are read-only. Account email is read-only for the currently supported provisioned-account flow. Phone, CNIC and address are reserved for the subsequent private step, rather than sent to the profile table. The action is Save profile until the complete continuation flow exists.

Nine distinct auth/profile browser scenarios passed across the main run and focused corrections. The main run passed seven and identified an enabled Save button after university switching; its handler already rejected the missing campus, and the button condition was fixed. The save/update rerun passed. A narrow dark-mode selector was corrected to target the existing theme radio; that rerun passed. Light profile and 320px dark selection screenshots were reviewed. TypeScript/lint passed; local demo directory SQL applied twice without duplicates. The user still needs to apply the hosted migrations before real profile persistence can be tested. Native app launch is verified, but the new profile screen's Android interaction remains unverified.

VER-01c was committed and pushed as eb502c5fa9df713e8b28e35cfb02a135ca234867; remote develop SHA verified. The profile task will be committed/pushed after review; its final SHA is available through git log.

## VER-01d Hosted setup and declarations — 2 December 2026

Added a repeatable public verification check. All five hosted checks passed: populated university/campus APIs (200), anonymous profiles denied (401), expected handler method response (405), and missing-auth submission denied (401). OPTIONS also returned 204 with the configured trusted preview origin. The authenticated CLI saw the configured project and deployed the tested address/accuracy declaration checks using the Management API, without Docker or API key retrieval. Both confirmations are required server-side and stored inside encrypted identity alongside consent/version/time. Local backend tests passed 27/27; Edge type check/lint and six affected handler scenarios passed in Deno.

Automatic approval review rejected an attempted --reveal metadata check as unnecessary secret access. No credentials were returned. Do not retry or indirectly retrieve secrets for this check. Deployment used the existing CLI login instead; authenticated evidence testing should use the application's normal synthetic sign-in flow. The public checks do not establish hosted upload performance, identity secret correctness, owner/cross-user policies or staff authorization. APP-02a was pushed as f6ad9a2f420d4a42bc09b3b1a467333c4da1bbe0.

## APP-02b Private verification onboarding — 2 December 2026

Implemented A06/A07/A08/A11/A12: private CNIC/mobile/full address, required CNIC and applicable student-card sides, address declaration/proof or university-authorized confirmation guidance, private uncropped photo preview/replacement/removal, accuracy/consent, pending status and rejected resubmission. React state holds private drafts; leaving/signing out/submitting clears them. Native cleanup is restricted to owned app-cache paths; browser object URLs are revoked. Gallery originals are preserved. Photos are bounded and resized without cropping, with client output targeted at 300 KB below the 500,000-byte server cap. Account changes remount the form. Edits invalidate accuracy/consent, and address changes invalidate the address declaration.

Submission uses the existing authenticated session with a separate 90-second upload timeout, no client-chosen account/request ID, and no automatic retry. Ambiguous responses require status refresh. Student-card reverse-side declarations are retained in the encrypted payload. Returning from submission refreshes the profile and locks pending data; navigation dismisses to existing screens rather than creating duplicates. The final handler was deployed via existing CLI login without API key retrieval.

Validation: 14/14 auth/profile/verification browser scenarios passed in 2.1 minutes, with additional focused checks for read-only profile return and a fully visible replacement button. Node backend 27/27; unit boundaries 6/6; app TypeScript/lint and Edge type check/lint passed. Twelve hosted read-only metadata checks passed for RLS, private bucket limits and restricted RPCs. APK build passed in 21m 16s, signature verified, and update/install/launch succeeded. Size 99,068,383 bytes; SHA256 D39CA1B287CA769683680646400C346B7A6B9AF6EC2092CF24005C883C31A7AC. Native full upload, camera/permission behavior, cache cleanup and large-photo hosted performance remain unverified until the user signs in locally. No authorized USB phone is connected. Scoped review, retention/reconciliation and the remaining ride/media features are not implemented; this is not release ready.

The first browser run was interrupted at 243 MB free RAM while native compilation competed with Studio/emulator/Metro. Those project processes were paused safely and the suite rerun separately. Genuine defects found and fixed: empty-string children creating an Expo error overlay; duplicate profile history on return; stale profile/campus state on focus. The rejected-draft test was updated to make a real edit before expecting Save. Review summary cards were adjusted to the Figma proportions and screenshots reviewed. Studio, emulator and native Metro were reopened after the heavy checks. VER-01d was pushed as 7ae5936a9da9b21f6c44e3363645e7dc21398825.

## DB-03 Scoped student review transaction — 2 December 2026

Added and applied migration 20261202000100. The server-only function requires a trusted MFA result, an active/unexpired university-admin assignment for the request's campus/university, an active directory, a matching pending profile and a different reviewer/student. Coordinators and global system-admin assignments do not grant private student review. Approval requires six explicit review confirmations, complete evidence including the reverse card where required, and a future verification expiry. Rejection uses actionable reason codes so sensitive free text cannot enter audit logs. Profile, request, private decision and audit update atomically; retries are idempotent and verified-roll conflicts roll back everything.

Ten new SQL scenarios pass, with 37/37 combined backend checks passing. The hosted migration completed through existing CLI login and all five new RLS/grant flags passed. No staff role was assigned and no student decision was created. The SQL MFA flag is accepted only from a trusted service role; the upcoming HTTP endpoint must derive it from a verified AAL2 session, never client JSON. Staff API, MFA enrollment/viewer UI and live staff authorization are not implemented yet. The retention deadline is recorded; the deletion/appeal-hold worker remains open. APP-02b was committed and pushed as 8df68df3887f48dd8ed33063fb26e31bd1e27402.

## SEC-01 Public repository review — 4 December 2026

The owner changed GitHub visibility to public and requested a credential check. Confirmed public visibility, fetched published refs and audited all 20 reachable commits/315 unique blobs. Gitleaks 8.30.1 initially found four non-secret matches; each was reviewed and documented with an exact historical fingerprint. The reviewed scan passed with zero remaining findings. Independent comparisons found neither local private identity key in history; only the non-secret localhost origin matched. Historical credential/private-data paths were absent, and local environment/secrets/APK files remain ignored. See SECURITY_REVIEW.md for scope and limits. No real exposed credential was found, so no provider rotation was triggered. Repository visibility and branch policy were not changed by the agent.

## VER-01e Safe upload diagnostics — 4 December 2026

Unexpected server failures now report only a fixed processing stage and numeric status; no exception, identity, account, file path, key or request content reaches diagnostics. Development builds distinguish an incomplete transport from the HTTP status, without printing headers or bodies. Failure reporting cannot interfere with abort/cleanup or change the response. Backend 38/38, affected handler 7/7, app TypeScript/lint and Edge type check/lint passed. The function was deployed using existing CLI authentication. This adds diagnosis, not a claimed fix for the unresolved native submission.

The restarted emulator repeatedly showed a System UI ANR. Cold boot with `-no-snapshot` preserved userdata and restored the visible welcome/sign-in UI. Metro is running on 8084. The user was asked to sign in privately again; continue independent staff backend work while waiting. SEC-01 was pushed as 9e48c039b9a6fa8a2d6ea5428a42b9ed15d718e7.

## VER-02a Staff decision endpoint — 4 December 2026

Implemented and deployed `review-student-verification`. It checks the bearer account online and verifies signed claims with the pinned Supabase SDK, matching account, issuer, authenticated audience/role, session identifier and token time bounds. It requires AAL2, a currently verified TOTP factor and a TOTP authentication method. Reviewer identity and the trusted MFA result are server-derived. Strict bounded JSON accepts only decision fields; approval requires all six confirmations and a future validity date, rejection requires an allowlisted reason. Existing SQL remains authoritative for active campus/university scope, self-review denial, concurrency, idempotency and atomic audit/state changes. Generic errors contain no Auth/SQL detail.

Validation: backend 45/45; new handler 7/7 in Node and Deno, including real SDK asymmetric-signature verification and rejection of edited assurance claims. Edge type check/lint passed. All seven hosted public configuration/denial checks passed. No staff role was assigned or live decision made. Staff enrollment/challenge screens, queue/private viewer, authorized document access auditing and retention remain open. Native authenticated submission is still waiting for the user's fresh local sign-in; its earlier uncertain result is unresolved. VER-01e was pushed as d97fd1cbf86427c4d97ad8d19584a7f34c068b4f.

## APP-02c Native multipart transport — 4 December 2026

The user signed in privately and the app restored that SecureStore-backed session after a normal force-stop/relaunch. The installed Expo 58 runtime replaces global fetch with Expo fetch; its multipart serializer rejects legacy URI-only RN photo objects. Native upload now appends an Expo File implementing the Blob/bytes interface, after checking owned-cache location, file existence and unchanged bounded size. Web retains its processed Blob. Missing cached files fail before transmission with an actionable reselection message. Development logs expose fixed transport categories only.

The fresh-process native test returned HTTP 201 and showed Review in progress. Hosted aggregate counts: one admitted/submitted attempt, one request, five private evidence objects, zero failed attempts. Explicit refresh remained pending; returning to profile exposed View verification status and read-only fields. The gallery original was preserved. Ten remaining cache files were approximately 25 minutes old, predating the successful test; the new ten picker/manipulator files were removed. Older force-stop orphans still need startup cleanup before pilot use. Hot reload during a private wizard can retain stale React state after effect cleanup; use discard/relaunch for native development retests rather than retrying stale thumbnails. Browser regression passed 14/14 in 2.3 minutes; TypeScript/lint and unit 8/8 passed. VER-02a was pushed as fc1ace49335ed76b85f95e7a49b013cffc5fdb34.

## PRIV-01 Startup photo-cache cleanup — 4 December 2026

Before mounting authenticated/application flows, clear only files in this app's ImagePicker and ImageManipulator cache directories. The shared ownership guard now lives under lib/privacy. Cleanup never traverses directories recursively or reaches gallery originals, auth storage or other caches. Unexpected paths/directories or I/O failure keep the startup gate closed with a retry action; a successful sweep runs once per process, not during active drafts. Web remains a no-op because its drafts use in-memory blobs/object URLs.

Unit 11/11, TypeScript/lint and three focused browser checks passed (sign-in/password/sign-out, full private submission, signed-out denial). The emulator cold-started with ten real synthetic leftovers and reached the welcome screen with zero cache files; the sole gallery fixture remained present. This covers local force-stop leftovers, not hosted upload reconciliation or reviewed-document retention. APP-02c was pushed as b3fa1c3d27528266b30e53cb25fad0f4f3a37234.

## STAFF-01 App TOTP and assignments — 4 December 2026

Added /staff and an Account support entry driven by active owner-readable staff assignments, not profile/user metadata. Inactive/expired assignments and inactive catalog scopes are excluded. The Figma U01B screen now supports existing-factor challenge, first-time provider QR/manual-key setup, explicit incomplete SathChalo factor restart, invalid-code feedback, scoped-assignment refresh and administrator-assisted recovery. Setup material and codes stay in component memory and clear on navigation/success/account change. Verified and unrelated authenticators are not automatically removed. Signed AAL2/current campus authorization remain mandatory at privileged server endpoints; client assurance controls navigation only.

The original 24px Figma recovery icons are reused with themeable strokes and unchanged geometry. Shared spacing, readable 15/16px copy/inputs, 48px controls, hidden scrollbars and fixed primary actions remain. Recovery dismisses to the existing support route, avoiding duplicated account screens. A new STAFF_SETUP.md preserves the requested account-creation steps without modifying the user's local edits to SUPABASE_VERIFICATION_SETUP.md; those edits must remain uncommitted unless the owner requests otherwise. PRIV-01 was pushed as d00f49c896055880762fb079de28b38db037e3f0.

Final browser regression passed 20/20 in 2.6 minutes, including six staff scenarios; TypeScript/lint passed. Synthetic light enrollment/challenge and narrow-dark screenshots were reviewed. Native real-provider TOTP remains unverified until the separate reviewer UID/campus is supplied and enrollment is performed privately in the app. No staff role or live MFA factor was created by the agent. The private queue/viewer and decision UI remain unfinished.

## DB-04 Audited private staff reads — 4 December 2026

The owner confirmed the reviewer's campus should match the test student. Read-only preflight found that the supplied reviewer UID was the pending student's own account. No role was assigned; a corrected separate reviewer UID was requested, and the campus confirmation is retained. Do not reuse the student account or weaken self-review denial. STAFF-01 was pushed as 20cced5ccd4421b4b48476504864153946df0dbd.

Added/applied migration 20261204000100. Three service-only RPCs provide a pending campus queue, sealed identity/application material and canonical document metadata. Normal API roles cannot execute them; the private authorization/audit helpers are also inaccessible. Reads require trusted MFA and an active/unexpired campus-specific university-admin assignment, matching pending profile/request and active catalog; self-review and global/coordinator access are denied. Lock order matches existing review transactions. Successful and denied accesses are audited without identity fields or arbitrary reasons. Denials return an explicit allowed=false result so their audit survives the RPC transaction.

Backend tests passed 51/51 with serial execution, including six new access scenarios; all four hosted grant/security flags passed. No hosted private identity/document was read and no staff role/decision was created during deployment. The upcoming Edge endpoint must verify signed AAL2 before these calls, decrypt only server-side and stream authorized document bytes without public/signed URLs. Queue/private viewer and decision UI remain open.

## STAFF-02 Development reviewer provisioning — 4 December 2026

The owner supplied a corrected reviewer UID and retained the same-campus authorization. Hosted read-only preflight confirmed one confirmed/non-anonymous/unbanned account, distinct from the sole pending student, zero existing assignments and an active matching catalog. A guarded transaction repeated those checks, assigned only campus-specific university_admin for 14 days and wrote a development-bootstrap audit entry. Postflight confirmed active/unexpired/temporary scope, the matching fictional university/campus, a distinct student and the audit entry. No private evidence, password or TOTP material was retrieved; no student decision was made. The earlier student UID received no staff assignment. Account identifiers and provisioning SQL stay ignored locally. The user can now sign in as the reviewer and enroll TOTP privately; live enrollment/review remains unverified.

DB-04 was committed and pushed as d9305b65752adfba0273e84efb4bc85850b87bba. The private-viewer endpoint work in the working tree is a separate, unfinished task; the user's edits to SUPABASE_VERIFICATION_SETUP.md remain untouched.


## VER-02b Private staff-viewer endpoint - 4 December 2026

Implemented and deployed staff-verification for audited queue, application and document reads. Shared online/signed-TOTP verification derives the reviewer and token expiry; service-only SQL independently enforces current active campus scope and no self-review. Identity is decrypted server-side only after authorization. Queue/application DTOs whitelist fields; documents use canonical bounded private Storage downloads through a no-store binary proxy, never public URLs. Maximum 30-second display leases are bounded by JWT expiry; expired processing fails before releasing private data. Raw exceptions, paths, ciphertext and keys never enter client errors.

Validation: backend 60/60 serially, focused Deno 20/20, Edge type check/lint and nine hosted public-boundary checks passed. A live authorized viewer read was not attempted; the owner must enroll TOTP privately. Client queue/viewer/decision screens remain the next task. STAFF-02 provisioning documentation was pushed as df5dd39b1646e1e96c35c45825825c09a424f64d. The owner's local SUPABASE_VERIFICATION_SETUP.md edits remain untouched.


## STAFF-03 Student review workspace - 4 December 2026

Implemented /staff/review against approved U03/U04/U05/U06/U06B/U06C/U07: authorized pending queue, application summary, explicitly revealed private identity, memory-only document previews with enlarge/fit, six manual approval checks, explicit university-record validity date, separate approval confirmation, allowlisted actionable resubmission guidance, and recorded/empty/loading/denied/expired/uncertain states. No driver review or ride permission is implied. Move the /staff entry to app/staff.tsx so typed routing stays stable alongside its child route. Shared components preserve readable spacing, light/dark appearance, centered icons and hidden scrollbar indicators.

Private client data clears on navigation, background/pagehide, expiry and authorization denial; abort/generation guards prevent stale responses from restoring it. Decisions use a server-generated operation UUID, serialize rapid taps and never automatically retry. Unknown/conflicting outcomes require queue reconciliation. The viewer response update was deployed with existing CLI authentication; no new secret/dependency was added.

Validation: full browser suite 30/30 in 2.6 minutes; a subsequent two-case preview/rapid-approval regression passed after native compatibility fixes. Unit suite 18/18 plus final seven affected unit cases; TypeScript/lint pass. Affected backend tests 14/14, Edge type check/lint and nine hosted public-boundary checks pass; the earlier full backend suite remains 60/60. Synthetic light application/decision/confirmation and narrow-dark screenshots were reviewed. Android production Hermes bundle exported successfully: 1,449 modules, 3.6 MB bytecode, under ignored .cache. This is a JS bundle check, not a new signed APK or live native staff review. Emulator reopened with its existing development APK and Metro 8084. Live reviewer enrollment/decisions remain pending private user testing; separate driver/vehicle verification is next. VER-02b was pushed as 7d5dda9ad9a7b5ac549a53caf32cfbe4f8a548c7. The user's unrelated Supabase setup-guide edits remain excluded.


## DB-05 Driver and vehicle foundation - 4 December 2026

Implemented/applied migration 20261204000200. Owner-readable driver licence-class/expiry metadata and vehicle drafts have RLS, no direct client/service writes and authenticated owner-derived save RPCs. They require current student verification and an active directory. Pending/suspended/revoked records are locked; material edits return the affected approval to draft and clear trusted reviewer fields, while unchanged saves preserve approval. No licence number, plate or evidence is stored in these readable tables. Driver and vehicle approval remain separate from student approval; there is deliberately no client approval operation.

The private eligibility guard rechecks current student validity, active matching campus/university snapshots, approved driver/vehicle, permitted reviewed vehicle category, ownership and licence expiry through the end of its date in Pakistan time. Future ride transactions must lock profile, credential and vehicle before using it. Pilot draft guardrails allow three current vehicles per driver, one motorcycle passenger and up to eight car passengers, all still bounded by reviewed legal capacity before publication. These are conservative application limits, not legal/registry validation. Evidence upload/review and driver screens are not implemented by this migration; no account was approved or vehicle created in the hosted project.

Validation: backend 72/72 serially in 8.3 seconds, including 12 new cases. Six hosted read-only metadata flags passed after deployment. No browser/native source changed in this task. STAFF-03 was pushed as 0add797c68b4365aa0d33f6b06682ce2f2d4a296, and draft PR #1 was refreshed. The owner requested authenticator installation guidance; the official Google Authenticator Play listing and private enrollment steps were supplied while development continued. Await the user's enrollment confirmation without requesting codes/keys.


## VER-03a Private driver details helper - 4 December 2026

Added a server-only helper for normalized licence number/class/expiry, plate and registered owner, requiring accuracy, licence ownership, vehicle-use authorization and consent declarations. AES-GCM uses the existing server encryption key with a separate driver domain bound to key version, account, vehicle and application UUID. Private values never become readable vehicle metadata or logs. Encryption and decryption reject malformed context, keys and ciphertext; changed binding or tampering fails authentication. This helper is not wired to an endpoint/mobile flow yet and does not approve or authenticate a licence.

Full backend suite passes 77/77; five new cases also pass in Deno, including random-nonce roundtrip, all bound context changes, key/ciphertext tampering and malformed private input. Deno check/lint pass. No new secret, provider, client dependency, migration or hosted private data access was needed for this helper. DB-05 was pushed as 7b4a32b99211a2a519e1cdca6255088e7c9babff. Next: private driver/vehicle upload admission and evidence transaction, then its server handler, review and approved mobile screens. The owner's authenticator installation/setup remains a private action alongside development.


## DB-06 Private driver submission and admission - 4 December 2026

Implemented/applied migration 20261204000300. Service-only admission creates a server UUID and immutable metadata snapshot with five-minute expiry, one-minute cooldown, one active attempt and five attempts/hour per account across vehicles. Current verified student/campus/ownership/licence validity are locked and checked. Finalization rejects changed driver/vehicle metadata or scope, expired/failed attempts, incomplete/extra/malformed documents and invalid ciphertext bounds. Exactly licence front/back, registration evidence and vehicle photo are required at canonical driver/request/kind paths in the existing private bounded bucket.

A single transaction writes the owner-readable request snapshot, private sealed details and private document metadata, marks driver/vehicle pending, clears their approval fields and audits submission. Student verification is preserved. Identical retries return the existing request without another audit; changed ciphertext/context cannot replace it. Abort authorizes cleanup only for an uncommitted owned attempt and never after a submitted request, including ambiguous commit responses. No normal API role can execute these functions or read/write private tables. No hosted request/evidence or approval was created by this deployment.

Validation: full backend 85/85 serially, including eight new submission/admission/privacy cases. Six hosted metadata/grant/Storage flags passed. An initial local SQL parser failure around a CASE expression was corrected before deployment. VER-03a was pushed as 68bcacee22f3ea28efac9d3119e8061091170e3b. Next: authenticated bounded driver multipart handler using the encryption/image validators, scoped driver review and the approved driver screens. Supabase setup-guide owner edits remain untouched.


## VER-03b Driver evidence HTTP endpoint - 4 December 2026

Implemented/deployed submit-driver-verification. It verifies the normal confirmed account online, accepts a bounded 2.1 MB multipart body with unique allowlisted fields, validates declarations and four required JPEG/PNG files, obtains trusted admission for the owned vehicle, and matches licence class/expiry against its server snapshot. Private details use account/vehicle/request-bound encryption. Real image bytes pass the existing dimension/pixel/MIME validation and metadata stripping before canonical private upload; original filenames are ignored. Finalization uses only the server-derived account, admitted request and sealed bytes. Safe abort must succeed before deleting attempted objects; ambiguous commits or aborts retain evidence. Diagnostics contain fixed stage/status only.

Extracted unchanged bounded-form behavior into a shared helper; the existing student endpoint was regression-tested and redeployed with that shared source. Registered-owner text is optional private metadata, not an added mandatory field on the approved driver UI. No new provider/key/bucket or client dependency was introduced. Validation: full backend 92/92; focused Deno 19/19; both upload entrypoint checks and five-file lint pass; eleven hosted public-denial/reachability checks pass. No live authenticated driver upload or approval was performed. DB-06 was pushed as 58e486730cf99aa3078b664fdf1406ca65c7ba9b. Next: scoped driver review transaction/viewer/decision endpoint and D01-D07 mobile workflow. Real reviewer enrollment remains pending private owner setup; Android Studio/emulator were left available with Metro 8084.


## DB-07 Scoped driver decision transaction - 4 December 2026

Implemented/applied migration 20261204000400. A service-only atomic review requires a trusted MFA result, active unexpired campus-specific university-admin assignment, active directory, current matching verified student and a different reviewer. Locks follow profile, credential, vehicle, request and assignment order. Approval requires six boolean manual checks, a permitted reviewed vehicle category, current licence, complete private details and all four actual stored objects matching metadata. Approved passenger capacity may be lowered but never exceed the request. Rejection requires an allowlisted actionable reason; student passenger verification is preserved.

Driver/vehicle/request status, reviewer/class/capacity, private decision, 30-day raw-evidence retention deadline and audit update together. Exact retries are idempotent; changed operation/payload cannot replace a decision and revoked staff cannot replay success. Normal API roles cannot execute the function or access private decisions. The upcoming HTTP endpoint must derive reviewer/MFA from the signed TOTP verifier, never request JSON. No hosted driver decision was made or account approved during this migration.

Validation: full backend 100/100 serially, including eight driver-review cases; five hosted grant/RLS flags passed. No mobile source changed. VER-03b was pushed as 4d9b846f955a7d2d2affb544099fb5fca948162f. Next: audited private driver queue/application/document reads, signed-MFA driver decision endpoint and D01-D07 mobile workflow, then rides/atomic seats. The real reviewer authenticator setup remains a private user action; the emulator/Studio preview was reopened earlier in this session. Preserve the owner's unrelated Supabase setup-guide edits.


## INT-01 Live staff integration and decision contract - 4 December 2026

The owner confirmed the reviewer workspace was ready. Live inspection exposed mismatches the prior isolated fixtures had missed: the client sent approved rather than verified, an offset date rather than the handler's UTC form, and no checks object on rejection; the server expected an invented AMR name rather than the documented signed totp object; and a roughly 1.2-second emulator/server clock difference exceeded the client's overly strict future-deadline check. Corrected all three boundaries without relaxing signature, AAL2, current TOTP, campus scope or no-self-review requirements. Rejection supplies empty checks; Pakistan end-of-day dates are converted to UTC. The client translates the trusted server HTTP Date to a local deadline capped at thirty seconds from request start and subtracts header rounding. Expose Date to trusted browser origins. Temporary numeric-only development diagnostics were removed.

Live Android now opens the authorized queue, application and private document preview; fixed-label inspection confirmed the image and enlarge control, then expiry cleared the view. No document pixels, passwords, QR/key/code or private field values were captured. Aggregate hosted audit snapshot: one verified TOTP factor, seven queue reads, three application reads and two document reads; one pending student, zero student decisions and zero driver requests. A safe automation attempt stopped at an offscreen control and another dump was temporarily unavailable; subsequent bounded UI checks passed. No approval/rejection was submitted.

Validation: backend 101/101, unit 20/20, affected server Node/Deno 15/15, typecheck/lint and eleven hosted public checks pass. Full browser suite passed 30/30 before the final clock helper; its scoped staff run then passed nine cases, and the new clock-skew document case passed a focused rerun after correcting the mock's stale CORS exposure header. Both live review endpoints were deployed with the corrected verifier; one failed deployment succeeded on retry. Current report saved to CURRENT_REPORT.md. DB-07 was pushed as fe572c2aab63479d34a56f95a5be568a6065d127. Next: audited driver private reads and signed-MFA driver decision endpoint, then approved driver screens. Preserve unrelated owner setup-guide edits.

INT-01 Android production export also passed: 1,450 modules in 8.1 seconds, 3.6 MB Hermes bytecode under ignored .cache/export-android-review-integration. No native dependency or new signed APK was introduced.


## DB-08 Audited private driver reads - 4 December 2026

Implemented/applied migration 20261204000500 with service-only driver queue/application/document RPCs and private authorization/audit helpers. Reads require trusted MFA, current verified student, matching pending driver/vehicle/request metadata, active campus university-admin scope and a different reviewer. Lock order matches driver review. Queue responses expose only six summary fields; ciphertext/binding IDs and canonical paths are returned only to the trusted service. Successful and denied reads persist fixed audit events; denied results contain only allowed=false. Expired pending licences remain inspectable for an actionable rejection while approval stays denied.

Validation: six new read scenarios plus the existing eight driver-decision scenarios pass; full backend 107/107. Four hosted grant/helper flags passed after deployment. No hosted driver material was accessed and no account/decision changed. INT-01 was pushed as efac0ba2a0c4e60278c7b622ba075d94aecc55c1. Next: signed-TOTP driver viewer/decision HTTP endpoints, then the approved mobile driver workflow. Update CURRENT_REPORT.md as the next milestones finish.


## VER-04 Driver staff HTTP endpoint - 4 December 2026

Implemented/deployed driver-staff-verification for queue/application/document/decision operations. It reuses the live-verified online/signed TOTP verifier and strict bounded JSON reader; actor/MFA are derived server-side. SQL independently enforces campus scope/state and no self-review. The service decrypts account/vehicle/request-bound driver details only after audited authorization and verifies class/expiry against the immutable request. Client DTOs omit owner/vehicle binding IDs, keys, ciphertext and paths. Documents use canonical no-store binary proxies and exposed server-date/expiry headers. Private previews are bounded by JWT/30-second leases and expire before late bytes are released.

Approval uses canonical verified status, six explicit checks, reviewed category/capacity and exact operation confirmation; rejection requires allowlisted guidance. Conflicts/unknown results return generic errors without optimistic success or automatic retry. Shared JSON-reader extraction retains the student handler contract. Validation: backend 115/115, unit 20/20, driver/student-handler Deno 16/16, Edge typecheck/lint and thirteen hosted public checks pass. No live driver request or decision was created. DB-08 was pushed as 2da9fd1877e08d5e1e761f70cde3cc896522d0be. Next: approved D01-D07 onboarding and staff driver-review UI, then live integration and ride/atomic-seat work. CURRENT_REPORT.md reflects implemented versus untested work.

## UI-05 Home portal - 4 December; handoff 5 December 2026

The user requested Home immediately after account authentication, with applications inside the portal. Implemented Home, Requests and Account routes, root/session landing, voluntary student requests/status, a simple approved badge, assigned staff entry and secondary password support. Status now offers Back to home, and approved/expired states use current validity without granting privileges. Focus/foreground reads are account-scoped, obsolete responses ignored, loading bounded to ten seconds and snapshots cleared on blur/account change. Portal entry performs no profile/role writes. No backend authorization or signup policy was weakened.

Figma section 81:4159 contains eight editable amendment frames and shared Welcome/Commute/Navigation components, with inspected light/dark compositions and working sign-in/tab/request links. Frame IDs and the explicit scope amendment are recorded in UI_BASELINE.md and SCOPE_UPDATES.md. The original full ride design remains the implementation reference. Do not revert to a compulsory verification or support landing screen.

Final checks: auth/portal/private-verification/staff browser 41/41, entry/visual browser 15/15, unit 20/20, TypeScript/lint and Android JS export pass. Native Requests/Account/Home tabs and approved Home status were checked in the running emulator; 64 dp tab height and full Home layout verified. No live decision/approval was made in this task. Previous backend 115/115 evidence remains unchanged. Existing debug APK retained; physical phone/media/release tests remain open. Native Metro 8084 and web http://localhost:8083 were running at validation; Android Studio is open.

VER-04 is pushed as af6ed41767b4e02226238e5c68a8faa58baa913d. Commit/push this completed UI-05 slice on develop and verify origin; keep the draft PR into main. Preserve the owner's unrelated SUPABASE_VERIFICATION_SETUP.md edits. Next: driver onboarding/review client and live integration, followed by ride lifecycle/atomic seats. Ride booking and driver mobile applications are explicitly unavailable in the portal while unfinished; do not claim feature completion from this UX task. The previous session's final elevated cleanup stopped because automatic approval review hit a usage limit; no operation from that failed call was executed.

## DRIVER-01 Mobile driver application - 5 December 2026

UI-05 is pushed and verified as 98bb0d856ae48cbf56f8713c36f64ba0fc20db2a; draft PR #1 reflects the Home portal. Implemented approved D01-D07 via Requests > Become a driver. Verified students prepare licence/class/expiry, both licence sides, vehicle model/type/color/private plate, total occupants, registration/photo, review and consent. Other signed-in users can explore requirements and return Home. Pending/rejected/approved/restricted states, server eligibility, latest guidance, private previews, discard/background cleanup and bounded uncertain-outcome refresh are implemented. Metadata RPCs are strictly whitelisted; number/plate go only through encrypted private submission. Shared photo components preserve the separate student allowlist. No dependency, service, key, migration or security gate changed.

Validation: unit 25/25, final driver browser 8/8, related portal 11/11 and student-upload 5/5, TypeScript/lint and Android JS export pass. See TEST_REPORT.md for the preview-layer/test correction sequence. Native real-backend test submitted wholly synthetic driver/vehicle data and the sole confirmed synthetic fixture as four photos; the app shows under review. A read-only aggregate query confirms one matching pending request and four private documents/objects. No approval, profile or staff role was granted/changed. Never manually approve this application to bypass the review workflow.

The native app is on driver pending status; Metro 8084 and browser http://localhost:8083 are running with /driver HTTP 200. Existing development APK retained. Commit/push this completed DRIVER-01 task immediately on develop; exclude the owner's SUPABASE_VERIFICATION_SETUP.md changes. Next: staff driver queue/application/private-document/decision UI using the deployed signed-MFA endpoint, then real reviewer integration and ride/atomic-seat work. New credentials are not required for staff UI implementation; a reviewer must enter their own authenticator privately for live testing.

## STAFF-03 Mobile staff driver review - 5 December 2026

DRIVER-01 is pushed/verified as f7c39af04b8b190d866b00e5b33be998b84565cf. Implemented /staff/driver-review and the assigned authenticator-confirmed workspace entry using approved U08/U08C. Reused the student review controller, binary/clock-safe HTTP and cleanup with separate driver DTOs/checks/reasons/serializer. Private number/plate are masked until deliberately inspected; four driver evidence kinds remain separate from student kinds. Approval requires six manual checks, permitted vehicle categories, reviewed capacity within submitted limits and explicit confirmation; expired/incomplete evidence blocks approval. Rejection sends actionable guidance without changing student approval. Backend remains authoritative for signed current TOTP, campus scope, no-self-review and atomic snapshot updates. Normal Staff Back returns Home; recovery remains explicit.

Unit 31/31, scoped staff/student/MFA browser 26/26 and added focused driver revocation 1/1 pass. The final expanded Home-navigation/denial/signed-out case passed its focused rerun after a test-budget timeout. TypeScript/lint and Android JS export pass. The owner privately prepared the reviewer; real native queue/application/licence image access and expiry clearing pass. Aggregate audit counts: two queue, two application and one document read; one synthetic pending driver and zero approved. No private content or authenticator material was captured, and no live decision was submitted. See TEST_REPORT.md for safe automation stops and exact validation sequence.

Keep the existing development APK and local native Metro 8084/web 8083. Preserve the unrelated owner setup-guide changes. Complete the validated task's normal commit/push on develop, verify the remote and refresh draft PR #1. Next: ride publication/discovery and transactional seats/bookings; then maps/list fallback/matching/cost and private communication. Live driver approval/rejection, physical-phone/media measurements and retention/reconciliation are still open; do not bypass driver approval to make ride testing work.

## FIX-06 Preserve staff review progress - 5 December 2026

The owner reported the automatic private-review page interrupting student/driver decisions. Replaced timer-driven navigation and full-draft erasure with an inline pause on the same page. Expiry/background still erases private application fields, images, reveals and pending reads. Only the opaque request/version/document-kind handle and non-sensitive check/date/reason/type/capacity choices remain in component memory. Resume explicitly reauthorizes and refetches; unchanged server revisions preserve choices, changed/missing revisions reset them. Denied access, leaving the route/account, and uncertain in-flight decisions still clear the whole draft. There is no automatic approval, decision retry, lease extension or persistent draft.

Both development viewers were redeployed through existing CLI auth, preserving internal signed TOTP verification and verify_jwt=false. New opaque versions use a separately derived HMAC key, not an unkeyed private-data hash. Node/Deno focused backend 18/18, unit 31/31, browser 25/25 plus two focused image-resume/repeated-background cases, TypeScript/lint, thirteen hosted public checks and Android production JS export pass. See TEST_REPORT for native evidence/limits. No migration, secret, dependency or hosted decision was introduced. Commit/push this fix before the next ride-publication foundation task; preserve the owner's SUPABASE_VERIFICATION_SETUP.md edits.

Native follow-up: the existing reviewer session opened the authorized driver queue, which returned the explicit caught-up/empty state on refresh. The smoke test therefore stopped before opening any application; a live expiry/resume cycle could not be exercised. No replacement application or approval was fabricated. Browser resume coverage and Android export pass; live native resume remains unverified until a pending application exists. Prior pending counts are historical snapshots, not current state.

## DB-09 Ride publication and discovery - 5 December 2026

FIX-06 was committed/pushed and origin-verified as 35be252825f41d1ddab11daea812d71bae791ea8. Implemented/applied additive migration 20261205000100 to the existing development project after local regression and a no-conflicting-table preflight. Added immutable published rides, ordered public-landmark pickup points and private exact-retry receipts. publish_ride derives owner/campus, locks profile -> directory -> credential -> vehicle, requires current separate approvals and validity covering departure, and bounds seats by reviewed capacity. Exact normalized retries return the same ride/audit; altered payloads conflict, and revoked actors cannot replay. Contribution uses fixed-precision PKR. No direct API-role table access or write is granted.

search_rides requires current student approval and returns at most fifty eligible same-campus rides in stable departure/id order, with literal destination filtering. It rechecks driver/vehicle/current and departure validity, changed scope, available seats and reviewed capacity. DTOs contain display names, vehicle description, coarse route labels and public pickup labels; omit account IDs, roll numbers, phone/email, plate, coordinates and private evidence. Manual public landmarks work without a routing provider; optional validated coordinates are stored only for the future map/detail integration. Never derive these from the private home address.

Validation: full backend 130/130, including twelve new publication/discovery/constraint/privacy scenarios; six hosted read-only metadata flags and four anonymous REST denial checks pass, as do TypeScript/lint. Initial local harness filename typo was corrected before deployment. No live ride or booking, synthetic approval, new secret, provider, dependency, map service or billing was introduced. This is the backend publication/discovery slice, not mobile ride completion: atomic booking/lifecycle and approved mobile ride screens remain next. No parallel final-seat race is claimed. Migration history remains unreconciled because prior development migrations used CLI db query; do not run db push blindly. Commit/push DB-09 separately; preserve the owner's unrelated setup-guide edits.
