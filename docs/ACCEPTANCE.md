# V4 acceptance evidence

28 December experience closeout: current190 unit/398 backend, configured170 and public18 plus development-only1 scenarios pass; schema1188/history39,65-table recovery and exact beta.14 packaging/native evidence are recorded in APK_BETA14_HANDOFF.md. Public catalogue285/411 matches. Owner defers physical-phone testing; fresh private inbox/MFA, media/GPS/network and institutional acceptance remain open. Five post-fix map assertions pass with a documented test-runner teardown limitation.

28 December academic closeout: owner authorizes full main promotion and skips
phone testing for now. Phone-dependent acceptance is DEFERRED, not passed. Fresh
unit166/backend394, TypeScript/lint, hosted1188/39 and all19 public/167 configured
browser scenarios have passing evidence across corrected runs. Private inbox/MFA,
physical media/GPS/network and institutional acceptance below remain explicit.
See FINAL_HANDOFF.md and CURRENT_REPORT.md for current delivery and limitations.

27 December medium-layout refinement: checked beta.13/code14 uses the approved
Forward brand, medium heading/card/navigation sizes and preserved readable body/
tap targets. Eleven browser cases,3 targeted unit cases, TypeScript/lint and native
data-preserving update/profile/support checks pass. Existing physical/private
operating acceptance remains open; no production claim.


27 December mobile closeout: checked beta.12/code13 adds adaptive video, dark call
surfaces, readable auth placeholders, reduced-motion animation, private foreground
banners and deterministic commute/fuel assistance. All 166 unit / 394 backend tests,
TypeScript/lint and 34 current browser cases pass across corrected runs. Native update retains
Home, loads own Ratings and opens support. Fresh physical video-fit/HD/network,
moving-GPS and institutional/staff acceptance remain open; no production claim.


26 December staff update: full backend394/unit159, seven real staff races,
29 unique browser scenarios across corrected runs and final coverage2/2 pass.
Hosted1188/39 and staff access boundaries pass. Checked local beta.11/code12
installs without clearing data; real own-profile and Requests support native
checks pass. Fresh private multi-role staff MFA/review/delegation/revocation
acceptance remains manual. No actual staff assignment or real applicant was
changed. See STAFF_OPERATIONS.md and APK_BETA11_HANDOFF.md. Existing physical,
inbox, GPS, network/media and institutional acceptance remains open.

26 December shared-route extension: full unit155/backend372/browser35 and two
real route races pass; hosted contracts/history match. Both roles share one
canonical route/revision, driver-only selection and consented foreground progress.
Browser synchronization uses fixtures. Checked local beta.10/code11 is documented
in APK_BETA10_HANDOFF.md. Physical moving-phone/two-device synchronization,
permission/resume, weak-network and coverage acceptance remain open.

25 December map extension: LIVE_MAPS.md records implementation/privacy evidence.
Foreground GPS has synthetic SQL/browser/native-adapter coverage and four real
PostgreSQL race passes. Android moving-phone accuracy, permission UX, two-device
sharing and road coverage remain manual acceptance on the new APK. No background
tracking, traffic-aware ETA or navigation certification is claimed.

Map beta.7 binary/signature/permissions/known-key checks and data-preserving AVD
launch/Home pass. Actual native OpenFreeMap roads/labels render with Hardware
GPU; the same binary shows a SwiftShader-specific label artifact on this AVD.
See APK_BETA7_HANDOFF.md. This establishes a native basemap render, not moving
GPS, two-device, native road-route or physical-phone accuracy acceptance.

Updated 24 December 2026. This index supersedes early design/scaffold notes
saying that all T01–T27 are unrun. It does not turn automated fixtures into
physical-device or production acceptance. See TEST_REPORT.md for dated results.

24 December PC closeout: the full authenticated browser run exercised133 cases,
with127 passes and6 stale-test failures. Corrected callback waits, approved dark
palette assertions and the staff-support read fixture; the final13/13 targeted
checks pass and cover every initial failure. All133 scenarios have passing
evidence across these runs; this is not one clean133-case run. Fresh TypeScript/
lint and56 hosted anonymous-boundary checks pass. The complete public APK hash
matches. Prior131 unit/320 backend passes and native evidence remain separately
recorded; application/backend source is unchanged.
Prior hosted schema1035/1035 and migration history31/31 match. National HEC
catalogue public audit matches285 selectable universities/403 locations; existing
pilot scopes remain. Owner confirms Android Google sign-in resolved17 December
following beta.4. New email/password signup and in-app confirmation are implemented
and deployed, with admission enabled after explicit owner approval and private
SMTP/template setup. The owner confirms live PC reset OTP/password update and
new-password Home, including for a Google-origin account. Fresh unused-address
signup, old-password rejection and phone OTP/reset remain unverified.
No emails or accounts were created remotely by these tests. Docker recovered;
three independent-connection Google/email races now pass, including both final-slot
arrival orders and duplicate email retries. Expanded recovery restores55 identical
tables, catalogue/email admission state, RLS and seat invariants. These do not close
the physical HD/p95/weak-network targets.

| Test | Evidence already obtained | Remaining live/physical acceptance |
| --- | --- | --- |
| T01 Unverified booking denial | Server eligibility/RLS and browser restricted-portal cases; authentication alone grants no booking authority | Broader final phone regression |
| T02 Approved publication | Publication SQL/client/UI tests; actual emulator publication/cancellation and owner phone publication | Final device regression |
| T03 Invalid publication | Seat/date/landmark validation in ride unit, SQL and UI tests | No new backend behavior outstanding |
| T04 Final-seat concurrency | Actual independent PostgreSQL sessions block; only one acceptance commits and capacity stays nonnegative | Hosted/live workload beyond the synthetic pilot is excluded |
| T05 Duplicate request | Unique active booking and bound exact-retry SQL/client/concurrency cases | Final two-account UI regression |
| T06 Cancellation restores once | Actual SQL concurrency and exact-retry seat restoration, including recovery drill | Final two-account UI regression |
| T07 Driver cancellation | Atomic cancel-all SQL cases and actual native synthetic cancellation | Final device regression |
| T08 Unauthorized private access | RLS/RPC/storage boundaries, scoped signed-MFA viewer and anonymous hosted denials | Broader actual-device negative cases |
| T09 Rating eligibility | Completed shared-trip/once-only SQL, actual-client/SQL/UI; genuine Android completion and Student2 History/5-star rating, hosted audit confirms one rating | Broader final phone regression |
| T10 Eligible recommendation order | Deterministic server/client scoring and explanations, hard filters before ranking/limit; ride UI cases | Final native filter/feedback integration |
| T11 Map/push failures | Landmark/list fallback, actual native pins; transport/lease/retry cases, actual receipt/tap, Android denial preserves inbox, native explicit opt-in/opt-out with zero active devices | Physical rotation/logout and quota-outage checks |
| T12 Campus staff isolation | Scoped signed-TOTP authorization, cross-campus SQL/client/HTTP denials and actual local PostgreSQL races; private-MFA reviewer resolves the exact synthetic report and reads campus overview with low-count demand suppressed | Broader live negative cases |
| T13 Complete journey | Real verification/publication/chat slices; fresh Android acceptance/start/complete, driving communication pause, Student2 History/rating/private report and closed native chat; authoritative completed ride/booking/one rating audit; reviewer dismissal and unchanged target status audited | Final phone regression |
| T14 Privacy/accessibility | Private identity storage, whitelisted public landmarks, map alternatives, readable type/48px targets, responsive/dark UI cases | Final real-phone accessibility pass |
| T15 Required identity evidence | Missing/invalid identity, address and applicable document-side SQL/client/HTTP/UI cases; genuine synthetic native submission | Broader final phone regression |
| T16 Duplicate/inconsistent identity | Keyed-digest duplicate detection, constrained submission and explicit manual-review checks; no automated approval | Live rejection/resubmission rehearsal |
| T17 Separate student/driver authority | Separate student, licence and vehicle approvals; denied publication without current driver authority; actual synthetic driver approval | Final device regression |
| T18 Expiry/restriction | Current-state locks, expiry/campus/vehicle/student triggers, SQL/client/race cases | Live restriction/revocation measurement |
| T19 Private review authority | Encrypted fields/private objects, online signed-TOTP role/scope checks, audited binary preview; native live review reads/expiry | Broader live negative review cases |
| T20 Rejection/resubmission | Atomic reasoned decisions, revision binding and resubmission SQL/client/UI cases | Live rejection/resubmission rehearsal |
| T21 Messaging/unread | Actual Android/web five-message exchange and unread recovery; private refresh/client/UI tests | Repeated real delivery-latency measurement |
| T22 Reconnect/deduplication | Persisted sequence/history, exact-message references, actual client/SQL and UI offline/recovery cases; native outage restores exactly one missed message, confirmed on device and database after correcting the test observer's RPC name | Repeated recovery latency; no timing claimed from the follow-up |
| T23 Participant/block denial | Current-party room tickets, RLS/private channels, block/tenant expiry cases; actual PostgreSQL races and hosted anonymous denials | Fresh live blocked-room exercise |
| T24 Call lifecycle/controls | Real phone/browser voice/video reception, owner-confirmed phone tone/video, PC mute/unmute/end, actual missed/terminal records; native emulator/browser automatic cutoff at 270 seconds after acceptance, backend reason limit and provider cleanup | Remaining physical controls and repeated measurements |
| T25 Media/network targets | Received phone video 360 x 640, playable audio, zero packet loss in the recorded short sample; 720p synthetic local source | Repeated setup p95/received-HD and real weak-network quality/fallback measurements; no target pass claimed |
| T26 Permissions/background | Native permission/audio-adapter and media-hook cases; actual AVD denials show Permission needed without capture; matching-ABI camera denial followed by explicit audio choice connects both UIs with two tickets; original OS flags restored; denied-dialog/setup cancellation and session-owned background regressions; proactive audio-choice render regression | Physical phone routing/permission regression |
| T27 Live communication revocation | SQL block/suspension triggers/races; actual authenticated block during an accepted two-party provider room retires the call with eligibility reason, native/browser revocation UI and provider cleanup; explicit unblock does not restore the call | Physical in-call interaction and broader staff-suspension regression; live block used a programmatic event on the existing chat control under the modal |

The read-only hosted schema audit verifies deployment agreement, not every
end-user journey. The concurrency/recovery runs use synthetic local PostgreSQL
17.12 and do not mutate hosted student identities. Room cleanup checks are
scoped to genuine synthetic test calls; no provider token is exported.

## Scope and handoff

FR-01–09, FR-12, AI-01 and AI-04 are implemented. The approved provisioned-account
fallback is available; .edu.pk Google OAuth is configured and live PC sign-in
passes. Owner confirms Android Google sign-in resolved. Public .edu.pk email/password
signup is enabled after approved setup; fresh
unused-address inbox confirmation still needs acceptance. Beta.6 adds isolated
OTP password recovery, accepted privately on the PC by the owner.
FR-10 personalization,
FR-11 recurrence, recordings, telephony, payments and store publication
remain outside this MVP. Profile-photo upload was not added to the approved UI.
The later approved map extension implements opt-in foreground GPS for confirmed trips; physical moving-
phone synchronization remains acceptance work, not an unimplemented feature.

On22 December the owner explicitly authorized the academic project handoff to
main through PR #1, superseding the earlier draft-only instruction. This source
promotion does not close the remaining acceptance items above. The generated
test-signed APK remains an academic beta. Evidence deletion remains disabled;
institutional approval/retention/recovery policy and provider quota dashboards
require owner/stakeholder review before real deployment.
