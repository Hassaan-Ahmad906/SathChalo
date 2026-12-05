# SathChalo current development report

Updated 5 December 2026 (Asia/Karachi). This is a development snapshot, not a release approval.

PC preview: http://localhost:8083 (HTTP 200 verified). Android Studio/emulator uses the installed development client and native Metro 8084. Both are local development processes; restart using SETUP.md if a later session finds them stopped.

| Area | Implemented | Evidence / remaining work |
| --- | --- | --- |
| Design / appearance | Approved 145-frame baseline plus eight user-requested Home/Requests/Account Figma amendment frames; shared components, readable spacing, centered controls, light/dark/system appearance | Rendered Figma and browser light/dark reviews; native portal navigation checked. Remaining flows must use the approved baseline. |
| Account access | Provisioned-password login opens Home; self-paced Requests, Account/password support, sign-out and SecureStore native sessions | New/pending/approved/restricted states, expiry and refresh behavior tested. Native Home/Requests/Account and restored approved status observed. Google OAuth and live password-policy verification remain open. |
| Student verification | Profile/campus selection, private identity/address, document processing/upload, consent, pending/rejected status | Real synthetic native upload returned 201; five private objects and locked pending profile confirmed. Startup/draft cache cleanup verified. |
| Staff student review | TOTP setup/challenge, campus queue, private application/document preview, approval/resubmission UI and atomic backend | User completed real TOTP setup. Live emulator queue/application/document access and expiry clearing now pass. No live approval/rejection has been made; decision client-to-handler contract and database behavior are tested. |
| Driver / vehicle verification | Owner-derived metadata drafts, expiry/scope guard, bound encryption, private four-photo upload, atomic review, audited signed-MFA HTTP API, mobile onboarding/status and staff review | Native synthetic submission with four private objects and real reviewer access/expiry clearing passed historically; the latest driver queue is empty. Approval/rejection contracts are tested; a live driver decision remains untested. |
| Rides / trips / booking | Mobile publication/discovery/pickup/booking, driver decisions, trip cancel/start/complete and history backed by protected RPCs | Backend 155/155, twelve real PostgreSQL races, unit 37/37, ride browser 10/10 plus portal 11/11 and native synthetic publication/cancellation pass. Two-account native booking, maps/matching and dispatch remain. |
| Maps / matching / cost | Driver-editable fuel-share calculator and existing public-landmark list fallback | Unit 40/40, focused browser and live native calculator checks pass. Eligible server-side ranking is implemented/applied (163 backend tests pass); mobile recommendations and native maps remain in progress. Owner confirmed a locally saved Free map key with no billing. |
| Communication / notifications | Booking notification records and private retry outbox; approved call layout reference | Owner notification isolation tested. Inbox, outbox dispatch/FCM, private chat, LiveKit tokens/voice/video/revocation remain. No push or media is connected by these records. |
| Feedback / staff operations | Scoped staff assignments and audit foundation | Ratings, report/block, account suspension/revocation handling, coordinator counts and system-admin management UI remain. |
| Operations / release | Android local toolchain/development APK, Git workflow and security checks | Retention/reconciliation workers, quota controls, full integration/security regression, physical-phone media measurements and final signed APK/demo handoff remain. |

## Current validation

- Backend: full suite now 163/163, including sixteen booking cases. Twelve real PostgreSQL 17.12 concurrency races pass with separate backend PIDs and observed blocking. Eight booking metadata flags and ten anonymous REST denial checks pass. Earlier Edge evidence remains below.
- Unit: 40/40 pass, including real mobile-client/SQL ride contracts, account/input/uncertainty boundaries, private review transport and clock-safe leases.
- Driver onboarding update: unit suite now 25/25, including the real driver client-to-real-upload-handler encryption/transport boundary; eight driver browser scenarios pass. Portal 11/11 and student-upload 5/5 passed in the related regression. The 24-case run had one incorrect preview-layer assertion; the final eight-case driver rerun passed after correcting it. TypeScript/lint and Android export pass.
- Driver staff update: unit suite now 31/31. The 26-case staff/MFA/student-review regression passed; added driver revocation and final expanded Home-navigation cases passed their focused runs. Live driver queue, masked application, private licence image and expiry clearing passed. Audit snapshot: two queue reads, two application reads, one document read; one synthetic pending driver and zero approved. No live decision was attempted.
- Browser: final full auth/portal/onboarding/staff regression passed 41/41 after the Home flow amendment. This includes eleven portal cases and the existing private-upload/review checks. See TEST_REPORT.md for earlier failures and fixes.
- Entry/visual browser regression: 15/15 passed after the portal change; typecheck and lint passed.
- Hosted: thirteen public reachability/denial checks pass; migration-specific RLS/grant metadata checks pass.
- Live Android: real reviewer TOTP setup, authorized queue/application/document preview and private-view expiry clearing verified. Aggregate audit counts confirm access without exposing private fields. No student decision was submitted.
- Device access: emulator/development client and Android Studio are available. Physical-phone authorization/media tests remain open.

## Home-first UX amendment

Sign-in and restored native accounts now enter Home without a compulsory verification or password form. Requests contains student applications/status; Account contains profile, request management, password support and sign-out. Approved users see a small approval badge; other users get one useful status row and may apply later. Staff-only accounts get their assigned workspace entry. Protected backend rights are unchanged; no account was approved as part of this task.

The existing Android development client navigated all three tabs and displayed the current approved student status. Tab targets measured 318 x 168 physical pixels at density 420 (about 121 x 64 dp). Home and light/dark browser views were inspected; no identity documents or authenticator material were captured. Android production JavaScript export passed: 1,460 modules, 3.7 MB Hermes bundle. No native dependency, new APK, migration, service configuration or cost was introduced.

Ride booking remains explicitly unavailable while unfinished. Driver applications now open voluntarily from Requests; current student approval and manual driver review remain required. This does not mean the remaining core features are complete.

## Integration fixes found in this session

The previous isolated fixtures missed three real-boundary mismatches. Approval now sends the canonical `verified` status and UTC expiry while retaining Pakistan end-of-day meaning; rejection sends the required empty checks object. The server accepts Supabase's documented signed TOTP method object. Private display deadlines translate server time conservatively and never exceed 30 seconds from request start. These fixes preserve signed AAL2, current factor, campus and no-self-review checks.

No completion percentage is claimed: test counts do not measure feature completion. Core ride and communication work remains, so the original delivery schedule is at risk. Prioritize the missing verification flow, then atomic booking and communication; avoid stretch work or new cosmetic redesigns.

## Next execution order

1. Ride lifecycle and transactional booking/seats, then maps/list/matching/cost.
2. Private chat/calls/notifications, ratings/reporting/minimum staff flows.
3. Retention/reconciliation, security/integration/device regression and signed APK handoff. Complete live driver approval/rejection under manual reviewer control as part of integration; do not provision an approval shortcut for ride testing.

Use develop with immediate pushes and draft PR #1 into main. The owner's local edits to SUPABASE_VERIFICATION_SETUP.md remain preserved and excluded. No paid service or billing change was introduced.

Review progress fix (5 December): private-preview expiry/background now pauses inline and preserves non-sensitive session choices. Resume rechecks access and evidence revision; changed applications reset checks. Private fields/images still clear; uncertain decisions require reconciliation. Relevant backend 18/18, unit 31/31, browser 25/25 plus two added cases, static checks, thirteen hosted public checks and Android JS export pass. See TEST_REPORT for native validation limits. Both viewers deployed; no live decision was made.

Native follow-up: the existing reviewer session opened the authorized driver queue, which returned the explicit caught-up/empty state on refresh. The smoke test therefore stopped before opening any application; a live expiry/resume cycle could not be exercised. No replacement application or approval was fabricated. Browser resume coverage and Android export pass; live native resume remains unverified until a pending application exists. Prior pending counts are historical snapshots, not current state.

DB-10 is implemented/applied: protected seat request/accept/reject/cancel, current campus/approval/expiry/capacity checks, exact retry/conflict handling, once-only seat restoration and transactional notifications/outbox. No hosted booking was created; mobile booking integration and notification dispatch remain open. See TEST_REPORT for real local PostgreSQL race evidence. No new provider/key/app dependency or paid resource.

DB-11 deployment: additive migration applied successfully to development; all seven lifecycle metadata flags and sixteen anonymous REST denial checks pass. Twelve development migrations are applied, with CLI migration history still unreconciled. No hosted trip mutation/test approval was performed.

RIDE-01: Home ride entry points are live. The approved driver privately signed in and native publication/cancellation passed; read-only aggregates confirm one synthetic ride cancelled, zero open, and exactly one publication/cancellation audit each. Native live passenger/driver booking, acceptance/completion and physical media are still unverified. No approval or private identity was changed by the agent. Final visual/navigation/export details are in TEST_REPORT.

Final RIDE-01 validation: TypeScript/lint pass. Android Hermes export .cache/export-android-rides-final-transport passes with 1,473 modules, 3.8 MB bytecode in 11.5 seconds; no new native dependency/APK required. Home/rides web pages and native Metro returned HTTP 200. Final native state is signed-in Home, with exactly one cancelled synthetic test ride and zero open test rides.

## AI-01A Eligible recommendation backend - 5 December 2026

AI-04 is pushed/origin-verified as 6d75cc7f85a39e0b4b6447adf531a1b1a39fa3c3. Added and applied additive migration 20261205000400 after a no-conflict development preflight. search_rides and recommend_rides share one current-student/campus/driver/vehicle/departure-validity/seat boundary. Rank the whole eligible set before limiting results; stable score/departure/UUID ordering. Public pickup straight-line proximity or literal waypoint-word similarity, preferred departure and optional budget are deterministic preferences. Rating remains explicitly neutral/unavailable until feedback exists. Weights .45/.30/.15/.10; absent budget redistributes proportionally. Matching never represents safety or road travel distance. Only whitelisted display/match fields leave RPCs; private helpers and direct tables stay denied. Ordinary list fallback is preserved.

Validation: backend 163/163 (eight new formula/ranking/eligibility/coordinate/fallback-grant cases), existing unit 40/40, TypeScript/lint pass. Development metadata 5/5 and all seventeen anonymous REST boundaries pass. No hosted ride/booking/approval was created or changed. Thirteen development migrations now applied; CLI history still needs reconciliation before db push. No app/native dependency added in this slice. Owner confirmed MapTiler Free key saved locally with no billing; never print or commit it. Mobile ranking/preferences and native maps remain next, not completed by the backend. Preserve owner SUPABASE_VERIFICATION_SETUP.md edits.

Mobile matching preferences/reasons and authorized list fallback are implemented (unit 42/42, live native read-only search). Browser evidence is in TEST_REPORT. MapTiler Free key is configured locally; Android style succeeds and mismatched User-Agent is denied. Native renderer is next.
