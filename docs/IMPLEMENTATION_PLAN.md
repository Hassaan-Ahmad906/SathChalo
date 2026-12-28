# Implementation plan

28 December final experience amendment is implemented: private map centering/warming, focused cards/sheets, optional session-only Smart commute, separate Android alerts/tips and reviewed catalogue/search. Full regression and exact beta.14 emulator/artifact checks pass; Application PR6 is merged and beta.14 is published; the final Markdown-only promotion records this handoff. Physical/private/institutional acceptance stays deferred. No further feature expansion is planned for this academic closeout.

27 December medium sizing/logo/README request: implemented and validated with
TypeScript/lint,3 targeted unit and11 browser cases. Checked local beta.13/code14
and native session/profile/support acceptance are in APK_BETA13_HANDOFF.md.
README-only PR4 is published on main; application changes remain on develop. No new backend/Auth or provider setup required.


27 December finishing polish: adaptive call video, muted compact auth placeholders,
reduced-motion-aware entry/ringing and private foreground banners are implemented.
Full unit 166 / backend 394 and focused call/banner/browser checks pass, with one
contention-timeout recheck now passing. Commute summaries/sorting and route-cache
fuel assistance pass final 14/14 UI checks; 34 unique current browser cases pass.
Checked beta.12/code13
and its native update are recorded in APK_BETA12_HANDOFF.md. No new paid provider or
backend/Auth setting change.


26 December staff amendment: role fallback and expanded university operations
are implemented, tested and deployed to development. New portals cover coverage,
member/driver/rating profiles, scoped team assignment, moderation and contact.
Own student/driver profile is read-only. Backend394/unit159, seven staff races,
29 unique browser scenarios across corrected runs, schema1188/history39 and
access boundaries pass. TypeScript/lint/Deno pass. Client bff2a22 and beta.11/code12/source6c7d23f are checked and pushed;
native install/own-profile/support passes; private multi-role/physical acceptance remains explicit.
See STAFF_OPERATIONS.md for the permission matrix and operating flow.

26 December shared-route amendment: planning defaults to fastest; passengers
have no route chooser and drivers use a compact alternative sheet. Canonical
server route/revision, driver CAS, public-pin-only initialization, private GPS
progress and labelled map controls are implemented and pushed in incremental
commits. Development schema/history and access boundaries pass. Full unit155,
backend372, browser35 and two real route races pass. beta.10/code11 native build, artifact checks and data-preserving AVD
install/search/road-render pass. Actual two-account and moving-phone acceptance remains separate;
see TEST_REPORT.md and the artifact handoff. No change to main/public beta.6.

25 December owner-approved map extension: inline Android/web maps, optional
public start/end pins, shortest/fastest road routes and confirmed-trip foreground
GPS. Backend applied/tested; browser8 focused cases and four real races pass.
Mapped-publication/chat/call3/3 checks and Android beta.7 packaging/AVD launch
are complete. Native basemap renders with Hardware GPU; physical two-device
GPS/native route/permission acceptance remains. LIVE_MAPS.md records scope and
limits; APK_BETA7_HANDOFF.md records the local artifact. Public beta.6 retained.

24 December PC closeout:133 authenticated scenarios exercised (127 initial passes,
6 stale-test failures), then13/13 corrected affected checks pass and cover all
failures. Fresh TypeScript/lint,56 anonymous hosted boundaries, schema1035 and
history31 pass. Full public beta.6 hash now verified. No application/feature/
backend change or rebuild; remaining private/physical/institutional acceptance
cannot be closed while the owner is unavailable. See TEST_REPORT.md for exact
scope and the distinction between broad/targeted runs.

22 December main handoff: owner authorizes the current academic beta to be
merged from develop through PR #1 with full history preserved. Final README and
acceptance/handoff wording follow that instruction; retain develop for future
changes. No new feature, migration or APK rebuild. Existing QA remains applicable
because app source is unchanged. Remaining manual operating/device acceptance
is tracked rather than replaced by a production-ready claim.

22 December closeout: the mandatory MVP features are implemented. OTP recovery
and six compatible email templates are complete; the narrow signup activation
was explicitly approved/applied. Owner accepts PC numeric recovery and new-password
Home for a Google-origin account. Final regression:131 unit,320 backend,14 affected
Auth browser, TypeScript/lint and APK checks pass. Beta.6/code7 is the current
checked artifact; see APK_BETA6_HANDOFF.md for release verification. No source
change or rebuild was needed for this closeout. Remaining work is fresh-address
signup, physical OTP/controls/network/HD/p95 and institutional operating acceptance,
not new MVP feature expansion. Historical milestones follow.

17 December authorized follow-up: national HEC catalogue imported/audited,
searchable signup campus selection and new-profile prefill implemented. Email
password/signup plus inbox confirmation is implemented and deployed disabled;
SMTP/template setup and actual delivery are still required. Source suites126
client/319 backend and complete auth browser13 pass; schema1035/history31 match.
A checked beta.5 build follows. No production/HD/performance acceptance implied.


15 December support/UI follow-up: brand/profile commit c11199f is pushed.
Campus reviewer contact publication and student email/dialer support replace
parent-page links. Existing campus reviewer/MFA boundaries remain authoritative.
Migration and staff function are deployed; schema1020/history30, backend312,
focused17 and browser27 plus final8/3 pass. README now explains the actual
three staff roles and verification workflow. Published APK remains unchanged;
real office details must be explicitly published by the assigned reviewer.

Baseline date: 30 November 2026 (Asia/Karachi). UI V1.0 is approved. This is the 14-day execution roadmap, not a claim of completed implementation. Schedule changes must be recorded rather than silently moving acceptance gates.

Current checkpoint: all approved MVP modules are implemented. The historical
milestone rows below preserve the evidence available at their original dates;
[CURRENT_REPORT.md](CURRENT_REPORT.md) and [ACCEPTANCE.md](ACCEPTANCE.md) supersede
their older not-started/pending wording. Feature freeze is in effect. Beta
0.1.0-beta.1 is published after checked build/launch and live Google sign-in;
physical-device/performance and institutional deployment acceptance remain.
Actual private-MFA report resolution/campus summary, matching-ABI denied-camera
audio fallback and native missed-message recovery have now been observed.

15 December entry correction: distinct `/sign-up` with university Google
registration, existing `/sign-in` password/Google flow and reciprocal links.
Welcome actions now have separate destinations; existing Auth policy and
verification gates are retained. This source/preview fix is outside the
published beta APK; see PROJECT_STATUS.md and TEST_REPORT.md for validation.

Update on 1 December: the user has roughly ten days remaining. [SCOPE_UPDATES.md](SCOPE_UPDATES.md) adds Pakistan-wide institution targeting, dark/system appearance and centered caller identity. Use the existing Figma spacing; compact implementation overrides are superseded. Working plan: days 1–2 native/auth; 3–4 verification/schema/RLS; 5–6 rides/maps/atomic seats; 7–8 communication, matching and minimum staff/feedback with feature freeze; 9–10 security/integration regression, APK and synthetic demo. Dependencies and actual results determine readiness; do not claim this schedule is a delivery guarantee.

## First milestone: repository and native feasibility

| Task | Acceptance criteria | Current state |
| --- | --- | --- |
| BASE-01: approved baseline | Approval, source specification, architecture, setup, decisions and test evidence are reviewable; local checks pass; commit is pushed | Complete: 254408e pushed and remote SHA verified |
| GIT-01: repository | Correct remote and branch agreed; remote history inspected; normal authenticated push succeeds | Complete: Hassaan-Ahmad906/SathChalo; owner made it public 4 December, credential audit passed. develop/main policy retained. |
| ENV-01: Android toolchain | Compatible JDK, Android Studio/SDK and adb available; at least one device/emulator recognized | ENV-01b/c passed. Reproducible Windows APK build and Android 37 emulator launch verified. |
| ENV-01a: native configuration | Backup disabled, legacy storage permissions removed, approved appearance applied through reproducible Expo config | Generated manifest/resources verified; TypeScript/lint and Doctor 20/20 pass |
| UI-02: compact layouts | Entry screens fit a short phone; necessary scrolling remains accessible with visible actions | Complete: 337ce8e pushed; seven browser checks pass; Figma guidance updated |
| UI-04: visual refinement | Icon appearance control, centered 48 px targets, concise copy, form surfaces, hidden indicators with usable scrolling, padded app mark | Complete implementation/review; all 15 distinct UI scenarios, auth 4/4 and unit 4/4 pass; commit/push before handoff |
| UI-05: home after sign-in | Home for all authenticated account states, voluntary applications in Requests, secondary Account support, unchanged protected authorization | User-authorized 4 December amendment implemented in eight editable Figma frames and native/web routes; full auth/portal regression 41/41, native three-tab navigation and Android JS export pass. |
| DRIVER-01: mobile driver application | Approved D01-D07, private licence/vehicle evidence, consent, pending/rejected/approved status and safe uncertain-outcome recovery | Implemented; driver browser 8/8, unit 25/25, related portal/student regression, static checks and Android export pass. Native synthetic request is pending with four private objects; no approval granted. |
| STAFF-03: driver review client | Assigned TOTP reviewer can inspect audited private driver evidence, confirm classes/capacity and record an explicit approval/resubmission | Implemented; unit 31/31, 26-case staff regression plus focused revocation pass, static/export checks and native queue/application/document/expiry checks pass. Live driver approval/rejection remains untested; synthetic application is pending. |
| APP-01: Expo workspace | Compatible versions locked; TypeScript/lint/Expo checks pass; approved welcome screen runs in local Android development build | Welcome and sign-in run in the Android 37 emulator. Physical-phone testing remains open. |
| SPIKE-01: Auth | Synthetic Google sign-in or provisioned fallback, secure session and sign-out verified | Contract/browser checks pass and synthetic provisioned sign-in reached Account support on the emulator against the configured project. Native password change, session restoration and Google integration remain open. |
| DB-01: Profile foundation | Active campus directory, owner-only drafts, protected approval fields, staff assignments and audit table | Migration applied to development Supabase; local policy and hosted metadata checks pass. |
| DB-02: Private student submission | Private evidence and identity records, owner-only status, complete-evidence transaction and idempotent audit | Backend and mobile onboarding implemented; hosted configuration passes. Native gallery/preview/denial exercised; live submission failure and successful cleanup remain unresolved. |
| VER-01a: Confidential identity helper | Require consent, normalize identifiers, bind ciphertext to its owner, use separate digest key | Local crypto tests pass; helper is deployed inside the authenticated submission endpoint. Hosted full-upload result remains unverified. |
| VER-02a: Staff decision API | Verified TOTP AAL2, server-derived reviewer identity, restricted campus transaction, strict decisions and safe errors | Implemented/deployed; backend 45/45, handler Node/Deno 7/7 and seven hosted public checks pass. Staff UI/viewer and live MFA/decision tests remain open. |
| STAFF-01: Staff authenticator | Active assignment entry, private TOTP setup/challenge, incomplete setup handling and current assignments | Implemented; full browser suite 20/20 and static checks pass. Live MFA waits for reviewer UID/campus confirmation; private queue/viewer/decision UI remain next. |
| SPIKE-02: Maps | Attributed MapTiler map and manual public pin; readable list fallback; routing entitlement documented | Not started; request restricted MapTiler key at this task |
| SPIKE-03: Media | Server-issued room token; two physical devices accept and connect foreground media; results recorded | Not started; request LiveKit configuration when required |
| SPIKE-04: Notifications | In-app delivery plus FCM token registration and measured delivery, or explicit push blocker | Not started; Firebase configuration requested when required |

Stop after each independently useful completed task to review, validate, update status, commit and immediately push. Do not accumulate multiple finished implementation slices while Git access is unresolved.

## Remaining roadmap

| Window | Required slices | Requirements / acceptance |
| --- | --- | --- |
| Days 1–2 | Approved baseline, repo, local Android build and integration feasibility | Native build and two-device call gate; record blockers immediately |
| Days 3–4 | Ordered migrations, least-privilege RLS, auth/onboarding, private identities/documents, staff review and driver gate | FR-01/02; T01, T08, T12, T15–20 |
| Days 5–6 | Vehicles, publish/search/map/list, public pickups, request/accept/reject/cancel | FR-03–06/12; T02–07, T14; concurrency and duplicate-booking checks |
| Days 7–8 | Trip transitions, persisted private chat/reconnect/unread, in-app/FCM, authorized foreground media and revocation | FR-06–08; T21–27; five-minute limit and weak-network fallback |
| Days 9–10 | Explainable eligible-ride ranking, contribution calculator, ratings/reports and minimum staff screens | AI-01/04; FR-09; T09/10; freeze new features at Day 10 |
| Days 11–14 | Security/integration/device regression, measured communication, bug fixes, signed local APK, synthetic demo and handoff | T01–27; no critical authorization, privacy or seat-capacity defects |

## Rules for each slice

1. Inspect current branch/status and upstream; preserve existing work.
2. Identify the requirement, Figma reference and meaningful acceptance checks.
3. Implement a small complete slice with error and empty states.
4. Review the diff and security boundaries; run the relevant checks and fix failures.
5. Record actual outcomes and device/service limitations in status and test report.
6. Stage only related files; inspect for secrets; commit with a meaningful Conventional Commit.
7. Push immediately to the agreed remote branch and verify its SHA. Report task, checks, hash, push result and next task.

No artificial commit splitting, fabricated authors/dates, force-pushes or teammate impersonation. Drop optional features before weakening verification or booking correctness.

## Deferred scope

Saved preferences and personalization are stretch. Recurring rides, demand prediction, background/lock-screen calls, live tracking, payments, iOS and separate staff web dashboards are future work. User profile-photo uploads are not part of the approved baseline.

VER-01b: upload admission and cleanup authorization completed locally; 17 SQL/crypto tests pass. Hosted migration deployment, HTTP upload and onboarding remain open.

VER-01c: authenticated evidence HTTP endpoint completed locally with bounded image validation, encrypted identity and safe Storage cleanup. Node 27/27; Deno image/HTTP 10/10; app/server static checks pass. Development Supabase setup guide prepared at the user's request. Next: hosted deployment/validation, mobile profile/evidence onboarding, scoped MFA staff review and retention/reconciliation before pilot use.

APP-02a: basic mobile student profile drafts implemented with scoped university/campus selection and read-only review states. Nine distinct auth/profile scenarios pass across main/focused runs; see TEST_REPORT for corrections and evidence. Hosted persistence and Android profile interaction remain unverified. Next: private identity/address/evidence steps, then authorized staff review; retain the existing security/ride gates.

VER-01d: hosted public catalog/auth boundaries verified; address/accuracy declarations enforced and deployed through existing CLI login. Private onboarding and authenticated app upload remain active work.

APP-02b: private identity/address/evidence/consent and pending/rejected mobile flows implemented. Full browser regression 14/14, focused return/viewport assertions, backend 27/27, unit 6/6 and static checks pass. Updated native APK compiled, signature verified, installed and launched. Live native upload/cleanup awaits the user's local sign-in. Hosted metadata checks pass without API key retrieval. Next: native integration, then scoped MFA staff verification and the ride lifecycle; retention/reconciliation remain release gates.

DB-03: scoped atomic approval/rejection transaction implemented, tested and applied to development Supabase. Backend 37/37 and five hosted review metadata flags passed. No reviewer role or student decision created. Next: verified-MFA staff endpoint, private viewer and staff screens; keep native synthetic sign-in/upload integration pending until the user enters credentials locally.


STAFF-02: separate confirmed synthetic reviewer provisioned with the owner's authorized campus-only university-admin assignment, 14-day expiry and audit. No self-review/global role or student decision. Live TOTP setup remains a private user action in the installed app.

VER-02b: private queue/application/document endpoint implemented and deployed. Online/signed TOTP and audited SQL authorize every read; server-only decryption, canonical no-store binary previews and bounded display leases are enforced. Backend 60/60, focused Deno 20/20, Edge static checks and nine hosted public checks passed. Next: approved queue/private-viewer/decision mobile UI and live reviewer integration, then driver/vehicle verification and rides. Retention/reconciliation remain open.


STAFF-03: implemented approved student queue, private application/document inspection, six-check approval with explicit validity/confirmation, actionable rejection/resubmission, saved/uncertain/empty/denied/expiry states. Signed server authorization remains authoritative; private client data is erased on lifecycle/expiry/denial. Native-compatible memory encoding adds no dependency. Live reviewer MFA/decision integration remains a private user test; proceed next with separate driver/vehicle verification and then ride lifecycle/atomic seats. No driver or ride permission is implied by this UI milestone.


DB-05: owner-only driver/vehicle metadata drafts, protected save RPCs, edit invalidation and current eligibility guard implemented/applied. Backend 72/72; six hosted metadata flags passed. No privileged approval path, licence-number/plate exposure or driver UI was added. Next: encrypted private driver/vehicle evidence, upload admission, scoped review and mobile flows, then rides with transaction locks and atomic seats. Live reviewer enrollment remains a private user test alongside independent development.


VER-03a: server-only private driver-detail normalization and account/vehicle/application-bound AES-GCM helper implemented; five Node and five Deno cases pass. Uses existing server encryption configuration, with no new credential/dependency. Next: private driver application/evidence/admission schema, trusted upload handler, scoped reviewer transaction/viewer and approved mobile screens. Do not expose licence numbers/plates in public vehicle metadata or mistake crypto tests for live driver verification.


DB-06: private driver request/details/documents, bounded admission, immutable metadata snapshot, atomic four-file finalization and safe abort implemented/applied. Backend 85/85; six hosted private-driver flags pass. Next: normal-Auth HTTP multipart handler with byte validation/metadata stripping and encryption; then campus/TOTP driver review and D01-D07 UI. No new provider credential is needed for this layer. Rides/atomic seats and remaining communication still follow verification.


VER-03b: authenticated bounded four-document driver upload, admitted snapshot matching, private encryption, real image validation/stripping and safe abort cleanup implemented/deployed. Backend 92/92, Deno 19/19, Edge checks/lint and eleven hosted public checks pass. Student handler regression passes after shared multipart extraction. No native source/dependency changed. Next: campus/TOTP driver review transaction and private viewer/decisions, then D01-D07 UI and live integration; rides and atomic seats still follow.


DB-07: campus/MFA-scoped atomic driver decision transaction implemented/applied. Eight new scenarios, full backend 100/100 and five hosted RLS/grant flags pass. Approval requires all manual checks, complete actual evidence, valid licence and non-inflated reviewed capacity/category; rejection preserves passenger approval. Next: audited driver private reads and signed-MFA HTTP review API, then approved driver screens and synthetic live integration. Keep hosted retention/reconciliation and all remaining ride/communication gates open.


INT-01: corrected real student decision serialization, documented TOTP claim handling and native preview clock skew; added cross-boundary/skew tests and verified live native reviewer reads/expiry without approving a student. Backend 101/101, unit 20/20, server 15/15, hosted eleven checks and browser evidence are in TEST_REPORT. Current status/report now separate live reads from untested live decisions. Resume the driver private-viewer/signed-MFA decision API, then driver UI and ride/booking lifecycle.


DB-08: audited private driver queue/application/document RPCs implemented/applied, with protected helpers and matching pending scope. Full backend 107/107; four hosted flags passed. Next: signed-TOTP driver viewer/decision endpoints, D01-D07 onboarding and staff driver review UI, then ride/atomic-seat work. Retain the live student decision and physical-phone tests as open items.


VER-04: signed-TOTP driver queue/private viewer/decision endpoint implemented/deployed. Backend 115/115, unit 20/20, focused Deno 16/16, Edge static checks and thirteen hosted public checks pass. SQL remains authoritative for private scope and atomic eligibility decisions. Next: approved mobile driver onboarding and reviewer screens plus real synthetic driver integration, then rides/transactional seats; remaining maps/media/notifications and release gates stay open.

FIX-06: student/driver preview expiry now pauses inline and preserves non-sensitive review choices, with explicit reauthorization and server-revision reset. Relevant Node/Deno, unit/browser, static, hosted public-boundary and Android export checks pass; live native results are in TEST_REPORT. Next coherent task: protected ride publication/public-landmark pickup points and campus-only eligible discovery, followed by atomic booking/lifecycle and approved mobile ride screens.

DB-09: protected publication and campus-only eligible list discovery implemented, locally tested (backend 130/130) and applied to development. Six hosted metadata flags and four anonymous denial checks pass. Publication retries are idempotent, immutable terms use fixed PKR, and public landmark points support a no-routing fallback. This is a backend-only slice; atomic booking/lifecycle/outbox plus true concurrent acceptance tests and mobile screens remain. FIX-06 is pushed as 35be252. Next: request/accept/reject/cancel booking with locked seats, then trip transitions and approved ride screens.

DB-10: request/accept/reject/cancel booking RPCs, exact-retry receipts, immutable agreed PKR, composite pickup/self/active uniqueness constraints and transactional owner notifications/private outbox implemented/applied. Full backend 146/146; seven real PostgreSQL races with observed independent-connection blocking pass; eight hosted metadata flags, ten anonymous denials and static checks pass. No live booking or UI integration claimed. Next: ride lifecycle/cancel-all, scoped reconciliation reads and approved mobile ride/booking/trip screens, then maps/matching and private communication.

DB-11: driver trip cancel/start/complete, atomic participant transitions, timestamp constraints, per-event notification deduplication and bounded participant/detail/history/operation reconciliation implemented. Backend 155/155, twelve real PostgreSQL races and static checks pass. Development deployment checks are in TEST_REPORT. Next: approved mobile ride publication/discovery and booking/trip integration; no unimplemented map/media/push is presented as working.

RIDE-01: approved mobile publication/discovery/pickup/request/driver decisions/trip lifecycle and history connected. Unit 37/37, final ride browser 10/10, related portal 11/11 and affected pickup/recovery/layout checks pass. Native read navigation and one real synthetic driver publication/cancellation pass with aggregate audit evidence; no open test ride remains. Final navigation/static/export evidence is in TEST_REPORT. Next: map integration/free setup when required, deterministic ranking/contribution estimate, private communication/notification delivery and remaining feedback/staff/release gates.

AI-04: D12 fuel calculator implemented with explicit editable assumptions, driver-inclusive occupancy and exact cent rounding. Unit 40/40, browser and native no-submission checks and static checks pass. No migration/provider/dependency. Next: eligible server-side ranking, then native maps when Free key is securely configured.

AI-01A backend completed/applied: eligibility-before-ranking, deterministic explanations and ordinary-list compatibility. Next AI-01B mobile preferences/explanations, then native Free MapTiler rendering/manual public pins with graceful failure.

AI-01B mobile preferences, reasons and availability fallback implemented; validation is recorded in TEST_REPORT. Next native MapLibre Free rendering and explicit public pin selection; preserve manual landmarks on failure.

MAP-01 complete: native Free public pin selection/search and coordinate matching/publication, ordinary web/no-map fallback, attribution, compatible APK and transformer/native-build fixes. See TEST_REPORT for actual native checks and failures corrected. Next MAP-02 authorized ride/search previews and waypoint presentation, then protected communication/dispatch; no routing entitlement or release readiness claim.

MAP-02 implemented/applied: authorized ride/search previews and waypoint/list fallback. Backend 168/168, unit 48/48, browser 3/3, static/export and hosted checks pass. Native live two-pin preview pending private sign-in. Next CHAT-01 protected persistence/authorization/idempotency/unread/block and minimal private refresh hints, then approved inbox/thread UI.

CHAT-01 protected messaging persistence/history/unread/block/private hints implemented/applied. Backend 180/180, real PG races 17/17, hosted metadata 9/9 and anonymous chat denials 10/10 pass. Next CHAT-02 mobile inbox/thread, private subscription/reconnect, read-only/unknown-outcome handling and live sender/recipient testing; then LiveKit/FCM. Native multi-pin MAP-02 QA now passes and left zero open synthetic rides.

CHAT-02 mobile inbox/thread complete with private refresh/reconnect, unread/block/read-only and uncertain-send handling. Unit 54/54, seven focused chat browser cases, portal/ride regression, static/export and real native private empty-inbox checks pass. Owner preparing a second approved synthetic student for live paired delivery; report this separately from fixture validation. Next notification center/dispatch, authorized foreground LiveKit calls, feedback/minimum staff and operational/release gates.

NOTIF-01 minimal owner notification inbox, revision-safe acknowledgment, private booking hints and mobile Home bell are implemented/applied. Backend 185/185, unit 58/58, true races 18/18, hosted and native checks pass. Live Android/web booking, five-message exchange, unread recovery, block/unblock, driver-active restriction and completed history now pass. Next CALL-01 authorized foreground media/free setup; then basic FCM delivery, feedback/staff and retention/quota/reconciliation/release checks.

CALL-00 native SDK/build feasibility is verified: installed compatible APK, local audio/video offer smoke, unit/static/browser checks and owner-confirmed free backend credential setup. Next CALL-01 protected call signaling/acceptance, token issuance and server revocation/cap controls, followed by real foreground UI/media tests.

CALL-01A signaling/receipts/revocation producers are implemented/applied with media disabled: backend 197/197, true races 21/21, eight metadata flags and six anonymous denials pass. Next CALL-01B provider admission and autonomous cleanup; then CALL-02 foreground voice/video UI and actual media tests.

CALL-01B trusted accepted-only admission and autonomous cleanup are implemented/deployed with media still disabled. Real scheduler/provider heartbeat, expiring proofs, least-privilege SDK grants, bounded worker leases and revision retries pass. Backend 221/221, unit 58/58 and offline Deno 3/3; full details and failure limits in CALLING_SETUP.md. Next CALL-02 centered incoming/outgoing/active UI and genuine paired media/revocation acceptance, then FCM, feedback/minimum staff and operational/release gates.

CALL-02 client integration is implemented behind a disabled server gate: centered UI, permission-aware media controls, background cleanup, exact retries and shared private hints; unit 67/67, browser 27/27, backend 221/221, static checks and Android export pass. Final live paired attempt did not reach Connected, so media acceptance is incomplete. Owner requested session wind-up on 8 December; cancel synthetic test data, disable initiation, save/push and hand off. Next resume diagnoses live calls before enabling, then completes remaining mandatory FCM/feedback/staff/operations.

CALL-03: initial Android permission/background lifecycle correction is implemented; client unit 75/75, calling browser 6/6 and static checks pass. Calls remain disabled until fresh paired native media acceptance. Owner resumed completion on 11 December and requested a standalone phone APK; validate/sign/install that package, then finish FCM (owner-guided server setup pending), feedback/minimum staff and operational acceptance.

FCM-00 owner setup guide completed: Spark/no billing and API V1 confirmed; six private local configuration checks pass. Implement native token permission/registration, server-only dispatch/retries and real delivery next; no push success is claimed from configuration.

APK-01 complete: standalone ARM64 internal-testing preview built, verified, installed with data retained and launch-tested on the emulator with Metro off. Local APK link shared; source tooling/checksum/limits recorded in ANDROID_PREVIEW.md. Calls remain disabled; push is not in this artifact. Next FCM-01 protected device registration/outbox dispatch and actual delivery, fresh paired calls, then feedback/minimum staff and operational/release gates. No release-ready claim.

FCM-01 complete/deployed disabled: private device registration with proof-bound account transfer, current approval, opt-out, rotation/expiry and pilot caps. Backend 229/229, real races 26/26, hosted flags 9/9 and anonymous denials 3/3 pass. No native module/token or actual push in this task. Next FCM-02 private authenticated dispatcher/leases/retries/minimal call alerts, FCM-03 native token lifecycle and actual delivery; fresh paired calling and mandatory feedback/staff/operations remain.

FCM-02A transport complete: seven focused tests, backend 236/236, Deno check/lint and real zero-send Google OAuth authentication pass. Secret stays local; push disabled. Next FCM-02B protected queue worker/leases/retries/call-alert expiry and deployment, then FCM-03 native permissions/token/account lifecycle and actual delivery. This is a tested server component, not working app push.

FCM-02B (13 December) complete/deployed disabled: private per-device receipt ledger, proof-authenticated worker, one-use dispatch, serialized lease callbacks, retries/revision safety and call-alert expiry; bounded five-second no-idle-HTTP scheduler, zero-send authenticated warmup and guarded enable/disable scripts. Backend 254/254; actual PostgreSQL 29/29 races; notification browser 4/4; TypeScript/lint/Deno check/lint; hosted metadata 10/10 and public denials 7/7 pass. Next FCM-03 native opt-in/token lifecycle and actual delivery. Feedback/staff/operations and final media/device acceptance remain mandatory.

FCM-03 client component complete (13 December): pinned Expo 58.1.11, secure random installation proof/choice, captured-session registration, explicit OS opt-in, token rotation, pre-logout/account-switch cleanup with retry markers, generic inbox-only taps and graceful web/older-native fallback. Unit 87/87, static checks and nineteen distinct auth/portal/inbox scenarios (two build-overlap timeouts pass on rerun) pass. Standalone ARM64 build/signature/alignment/known-private-key scan and data-preserving emulator installation/restored Home pass. FCM-04 native permission and actual provider send/receipt acceptance remains; source implementation is not receipt evidence. Required feedback/staff/operations remain.

FB-01 complete/deployed (13 December): completed-trip rating/comment, private reporting despite closed/blocked booking, exact references/retries, atomic audits/caps, trip/chat screens and versioned eligible rating ranking. Feedback SQL 8/8, client/SQL 3/3, real races 3/3, unit 90/90, static checks and 28 distinct affected browser scenarios across initial/rerun pass. Hosted metadata 10/10 and public denials 4/4 pass. Next staff workflows/mobile/deployment; feedback is in the final rebuild, not current 6b737aa APK.

WEB-01 reported localhost SSR issue recovered with stable non-watching review mode; three routes HTTP 200, browser no unknown-module error, parser/package/diff checks pass. No dependency or application change. Restore private Student2 session after reload, then resume actual paired call acceptance and FCM-02B worker/queue. Standalone phone APK remains available and independent of Metro.

CALL-04A: paired voice acceptance now has real emulator/browser evidence; video signaling/publication is observed, decoded receiving remains open. Previous synthetic fixture is completed/expired and all its rooms are absent with calling disabled. Preserve its history and use a fresh labelled fixture. Test helper faults and uncertain-action reconciliation are recorded separately from app behavior. Next finish receiving/native controls/revocation/cap and passive-session cleanup; FCM queue/native delivery and other core features remain.

CALL-04B complete: session-scoped background cleanup, TypeScript/lint and eight calling browser cases pass. Controlled calling is disabled; the old phone APK needs the final rebuild. Next FCM-02B protected queue/worker and FCM-03 native lifecycle/delivery, then feedback/minimum staff, operations and final acceptance. Prior uncertain live-video evidence remains open.

STAFF-04 (13 December): finish FR-09/role requirements with campus moderation,
restricted-account appeals, suppressed coarse demand/counts, and existing
system-admin campus assignments/audit. Backend/client/real-SQL concurrency and
24 affected browser scenarios pass; deployed metadata/denials pass. No new real
role assignment. Next: FR-04 hard filters, final APK and live push/media plus
retention/recovery/quota acceptance. These are required completion checks,
not stretch scope or a claim of release readiness.

DISCOVERY-02: required hard filters implemented/deployed; five SQL, two client
and twenty ride UI checks pass. Native validation follows the updated APK.
Remaining required tasks: controlled actual push/media integration, retention,
quota/history/recovery checks, final security/device regression and handoff.

OPS-01: synthetic manual database export/restore drill completed and reproduced
with preserved application data, RLS and booking invariants. Provider Auth/Vault,
private object binaries and policy approval remain separate recovery concerns.

OPS-02: evidence retention deployed, disabled, zero due. Nine focused SQL/HTTP,
two actual hold/claim races, Deno, ten hosted metadata and six public denials
pass. Final combined regression and operational/device acceptance remain.

OPS-03: migration history reconciled through the official CLI after 982 matching
schema contracts; all 28 versions verified without replay. Pilot aggregate
monitor and final 49-table synthetic recovery pass. Remaining work is device/
media and live staff acceptance, final security check, APK/demo handoff and
explicit operating/release approvals, rather than more feature expansion.

CALL-06 (14 December): real Redmi/browser video reception, PC remote audio and
owner-confirmed PC test tone on Redmi establish controlled reception samples
in both directions. Both provider identities/tickets and end/cleanup checked.
Server-only room-creation timeout fix is tested/deployed/pushed as d242260;
four adapter and thirteen HTTP cases plus Deno check/lint pass. Remaining work
is physical permission/routing/weak-network/live-revocation/automatic-cap and
repeated measurements, live new staff acceptance and release-policy review.
Do not add stretch features or claim a store/production release.

CALL-08 (14 December): real emulator microphone/camera-denial states verified;
original OS grants/flags and screen setting restored. True audio-only remote
subscription and in-place connected fallback implemented, with three focused
regressions, full client 103/103, call browser 10/10 and static checks passing.
Genuine booking accepted natively; passenger sees Seat confirmed. Next: rebuild
and verify the APK, native fallback, trip/feedback/report and final handoff.

APK-05 / JOURNEY-01: 8ba5107 preview built/verified/installed with retained Home.
Native notification denial/inbox fallback and opt-in/opt-out pass. Genuine
driver acceptance/start/complete, driving pause, passenger History/rating/report
and closed native chat pass; audit confirms one rating/completed states. Exact
synthetic report awaits existing reviewer's private MFA for moderation/summary
acceptance. New-APK camera fallback remains inconclusive; no new call retries.
Original OS settings restored. Final physical/network/policy gates remain.

CALL-09: reproduced cleanup/deadline/denied-dialog ordering defects fixed;
focused tests 17/17, call UI 10/10 and static checks pass. Native hard-filter and
dark/light visual checks pass; System restored. Commit fix, rebuild emulator
and phone previews, then finish bounded live media/staff acceptance when the
two private test sign-ins are ready. Do not relax gates or add stretch scope.

25 December integrated maps: paired search/map fields and automatic true shortest/fastest route comparison implemented; bounded spatial discovery retains campus authorization. Client and backend regression pass. Complete live provider and updated local APK acceptance next.

26 December: shared touch-friendly calendar added to ride, licence and staff dates. Existing typed values and server validation retained; browser/unit validation passes. Package and check beta.9 next.

## 28 December owner-requested experience closeout

Map warming/local orientation, focused chat/support cards, clearer hierarchy,
opt-in recent-commute assistance, private background alert channels, optional
weekly tips, reviewed campus supplement and acronym/city search are implemented.
Clean configured170, production-public18 and dev-preview1 checks pass, alongside
unit186/backend398 and static/authorization/recovery checks. Beta.14 standalone
build/native inspection and normal main promotion are the remaining release steps.
Physical media/network, owner inbox/MFA and institutional acceptance stay separate;
no forecast, paid AI, persistent profiling, background media or billing is added.
