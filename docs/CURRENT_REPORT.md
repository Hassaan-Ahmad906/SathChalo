# SathChalo current development report

Updated 4 December 2026 (Asia/Karachi). This is a development snapshot, not a release approval.

PC preview: http://localhost:8083 (HTTP 200 verified). Android Studio/emulator uses the installed development client and native Metro 8084. Both are local development processes; restart using SETUP.md if a later session finds them stopped.

| Area | Implemented | Evidence / remaining work |
| --- | --- | --- |
| Design / appearance | Approved 145-frame Figma baseline; shared mobile components, readable spacing, centered controls, light/dark/system appearance | Browser visual reviews and installed emulator checks; remaining flows must use the approved baseline. |
| Account access | Provisioned-password login, SecureStore native sessions, account support, password-change UI, sign-out | Synthetic native login/session restoration tested. Google OAuth and live password-policy verification remain open. |
| Student verification | Profile/campus selection, private identity/address, document processing/upload, consent, pending/rejected status | Real synthetic native upload returned 201; five private objects and locked pending profile confirmed. Startup/draft cache cleanup verified. |
| Staff student review | TOTP setup/challenge, campus queue, private application/document preview, approval/resubmission UI and atomic backend | User completed real TOTP setup. Live emulator queue/application/document access and expiry clearing now pass. No live approval/rejection has been made; decision client-to-handler contract and database behavior are tested. |
| Driver / vehicle verification | Owner-derived metadata drafts, expiry/scope eligibility guard, bound encrypted details, private four-document upload, atomic review, audited private access and signed-MFA viewer/decision HTTP API | Nine migrations and the driver review endpoint are deployed. Driver mobile onboarding/review screens and live driver integration remain next. |
| Rides / trips / booking | Planned only | Publish/search, pickup points, atomic seats, request/accept/reject/cancel/start/complete and trip history remain. |
| Maps / matching / cost | Planned only | MapLibre/MapTiler rendering, waypoint/list fallback, deterministic ranking and contribution calculator remain. |
| Communication / notifications | Approved call layout reference only | Private persisted chat, LiveKit tokens/voice/video/revocation and in-app/FCM notifications remain. The call design review does not connect media. |
| Feedback / staff operations | Scoped staff assignments and audit foundation | Ratings, report/block, account suspension/revocation handling, coordinator counts and system-admin management UI remain. |
| Operations / release | Android local toolchain/development APK, Git workflow and security checks | Retention/reconciliation workers, quota controls, full integration/security regression, physical-phone media measurements and final signed APK/demo handoff remain. |

## Current validation

- Backend: 115 scenarios pass; latest driver/student decision Edge cases pass 16/16 in Node/Deno.
- Unit: 20/20 pass, including the real client-to-handler decision contract and clock-safe leases.
- Browser: full auth/onboarding/staff suite passed 30/30. After the lease correction, nine staff cases passed in the scoped run; the corrected clock-skew case then passed its focused rerun. See TEST_REPORT.md for the fixture correction and exact sequence.
- Hosted: thirteen public reachability/denial checks pass; migration-specific RLS/grant metadata checks pass.
- Live Android: real reviewer TOTP setup, authorized queue/application/document preview and private-view expiry clearing verified. Aggregate audit counts confirm access without exposing private fields. No student decision was submitted.
- Device access: emulator/development client and Android Studio are available. Physical-phone authorization/media tests remain open.

## Integration fixes found in this session

The previous isolated fixtures missed three real-boundary mismatches. Approval now sends the canonical `verified` status and UTC expiry while retaining Pakistan end-of-day meaning; rejection sends the required empty checks object. The server accepts Supabase's documented signed TOTP method object. Private display deadlines translate server time conservatively and never exceed 30 seconds from request start. These fixes preserve signed AAL2, current factor, campus and no-self-review checks.

No completion percentage is claimed: test counts do not measure feature completion. Core ride and communication work remains, so the original delivery schedule is at risk. Prioritize the missing verification flow, then atomic booking and communication; avoid stretch work or new cosmetic redesigns.

## Next execution order

1. Approved driver onboarding/review screens and synthetic live integration.
2. Ride lifecycle and transactional booking/seats, then maps/list/matching/cost.
3. Private chat/calls/notifications, ratings/reporting/minimum staff flows.
4. Retention/reconciliation, security/integration/device regression and signed APK handoff.

Use develop with immediate pushes and draft PR #1 into main. The owner's local edits to SUPABASE_VERIFICATION_SETUP.md remain preserved and excluded. No paid service or billing change was introduced.
