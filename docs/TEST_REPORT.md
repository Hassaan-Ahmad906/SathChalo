# Test report

## 28 December exact beta.14 artifact acceptance

Source `41abcac2b6408ee0ca9b2d70795542f6b250fb5d`; 34,096,159bytes; SHA256 `04AA967E76F4A1805F90726B30CFFAF492A08C2410A1AC5161661E14D418ACB5`. The first candidate was superseded after native permission testing found a real picker-dismissal bug; only the corrected replacement is eligible for publication.

- **190/190 unit tests**, **398/398 backend tests**, TypeScript and lint pass.
- Clean packaged configured browser suite **170/170**; clean production public suite **18/18** plus **1/1** development-only caller preview. The production preview correctly redirects to Welcome.
- Five affected map browser assertions pass after the Android permission correction. The Windows runner needed its verified owned server stopped at teardown; its wrapper exit was nonzero, so this is assertion evidence, not a clean process exit.
- Read-only hosted schema **1,188/1,188**, migration history **39/39**, anonymous authorization boundaries and FCM server OAuth pass. OAuth validation sent zero pushes.
- Fresh synthetic recovery preserves **65 table fingerprints**, RLS/tenant/private denial, exact retries and seats, including **411 selectable locations**. The disposable container is removed.
- Full Git-history credential scan has no findings. APK signature, 16 KB alignment, standalone/non-debuggable bundle, ARM64 / API 24, permissions, four known server-credential exclusions and absence of synthetic QA configuration pass.

Native observations:
- Data-preserving update retains the approved synthetic driver and opens Home; the installed APK SHA256 matches the checked file exactly.
- First-use foreground permission leaves the map picker open, with no additional Google accuracy-settings prompt.
- Visually inspected native street-level centering and blue You marker at emulated Lahore GPS; it also works with Google improved accuracy OFF. These are synthetic GPS samples, not measured physical-phone accuracy.
- My location does not select a public pickup: Use this location stays disabled. Ordinary backgrounding dismisses the picker and removes its local preview.
- Account support loads the correct unpublished-contact state and keeps password inputs hidden until requested.
- Optional weekly tips default OFF, schedule one Android alarm on opt-in and remove it on opt-out; the test ends OFF.
- Actual Android activity/call/tips channels have importance4/5/3 and system sound. Lock-screen channel visibility is inherited(-1000); PRIVATE is requested by the app/server, while Android/user policy controls display.
- Native transactional alert registration and opt-out succeed; post-test aggregate confirms zero active push devices/calls and unchanged ride/booking/evidence counts. No message or call was sent.
- Google improved accuracy and app foreground-location grants are restored to OFF for renewed consent; optional tips/alerts are OFF and the existing account remains on Home.

Physical/private acceptance remains deferred, not passed. See APK_BETA14_HANDOFF.md for installation and limits.

## 28 December one-shot GPS and ready-camera correction

Native permission/picker checks passed, including manual fallback with no provider. With both fine/coarse grants, balanced positioning still returned no sample. The map preview now requests one High-accuracy foreground fix, still with no automatic settings dialog or watcher, and camera centering waits for map readiness. Adapter assertions cover High accuracy; full190 units, TypeScript and lint pass. Exact replacement acceptance follows.

## 28 December optional accuracy-dialog correction

The replacement APK preserved its picker through foreground permission, but the SDK then opened an extra Google accuracy-settings dialog which caused ordinary background dismissal. Map-preview one-shot requests now explicitly disable that optional dialog (installed Expo SDK option mayShowUserSettingsDialog=false). Available device fixes remain supported; location-unavailable fallback remains search/manual pins. Native adapter tests assert this option; fresh full190 units, TypeScript and lint pass. A further exact rebuild and native test are required.

## 28 December Android permission correction

Actual native testing reproduced a public map picker closing when its location-permission dialog appeared. An owned, bounded permission-request guard now preserves that picker only until the request settles. Ordinary background dismissal, location cancellation/expiry and private-data handlers are unchanged. Four new unit cases cover ordinary transitions, owned prompts, rejection and overlapping requests; the native adapter asserts prompt ownership. Fresh full190 units, TypeScript and lint pass. All five affected browser cases report passed (3.1m): reverse-name race, linked search/routes, background GPS cleanup, public pin picker and explicit locate. The worker had exited, but Windows teardown left the owned static server open; stopping only that verified server released the report. The wrapper exited nonzero from that forced teardown, so this is passing assertion evidence rather than a clean process exit. Rebuilt native acceptance follows.

## 28 December final PC regression result

Clean packaged configured suite:170/170 (8.5m). Clean packaged public suite:18/18
(52.4s), plus development-only caller preview1/1 separately. All19 public scenarios
have passing evidence in their correct mode. The initial production public run
was18/19 because the dev-preview test expected a screen intentionally disabled by
__DEV__; its snapshot correctly showed Welcome. The static suite excludes only
that preview, which retains its complete centering/mute/speaker/end assertions
in development. No real-call test is excluded; configured calls passed.

Fresh full unit186/186 and backend398/398 pass. TypeScript/lint,65 identical-table
synthetic recovery, public directory285 universities/411 locations, migration
history39/39, anonymous push boundaries and server Google OAuth checks pass. No
push was sent by authorization checks. APK/static/native acceptance is recorded
separately after the current build; no fresh physical/private acceptance claim.

## 28 December packaged browser QA

Fresh TypeScript/lint and full186-unit suite pass. Four packaged-browser smoke
cases pass: university Google PKCE/Home, private chat/realtime, guarded ride
deep links and explicit local map centering. Static QA export contains only
synthetic provider configuration and no dotenv secrets. Three server cases
verify read-only/MIME/HEAD behavior, known dynamic templates and hidden/traversal
file denial. Export reuse checks exact runtime Git equality. App authorization
and call/request deadlines are unchanged. Earlier memory-bound development
compilation attempts are diagnostic partial runs, not full passing evidence.
Read-only hosted history39/39, anonymous push boundaries and Google sending
OAuth pass without sending a message. Full170 configured cases follow.

## 28 December final rendering corrections

Fresh final TypeScript/lint and full183-unit suite pass after selection/account-
bound effect corrections;10 focused map/alert units pass. Approximate map fixes
are accepted only within measured10km/freshness bounds and labelled with wider
zoom. Backend398/398 passes. The interrupted full browser attempt exposed four
old expectations for controls moved into Trip details and shortened Google copy;
these are corrected without dropping connection, recovery or password checks.
A complete170-case run is restarted; prior partial results are not called a full
pass. The APK must be rebuilt from this corrected source.

## 28 December official-campus supplement and discovery

Four isolated database checks,3 search units and1 browser case pass: exact parent
IDs, reproducible SQL, idempotent replay, profile/staff preservation, eight public
teaching sites/two hidden records, policy/source tampering rejection, acronym/
city discovery and exact selected university/campus. The data-only development
import reports10 records/eight selectable and unchanged profile/staff counts.
No existing row, Auth setting, schema or role grant changed. Public audit and
current synthetic recovery are included in final regression.

## 28 December OS alerts and optional tips

Five native-adapter units and13 sender/worker cases pass. Checks cover private
audible priority channels, default tips opt-out, exactly one weekly schedule,
account/logout cancellation (including an in-flight enable), denied permission,
fixed hints instead of arbitrary URLs, short urgent TTL, separate call collapse
and generic non-identifying payloads. TypeScript passes. These are adapter/
transport tests; fresh background OS receipt is reported separately after install.

## 28 December optional intelligent commute shortcut

Six insight unit checks pass: authorization-set sorting, exact fresh fuel route
cache, repeated completed journeys, cancelled/no-show/future/stale/duplicate
exclusion, directional separation and deterministic input preservation. One
browser scenario passes: no history read before consent, bounded explicit read,
new-user fallback and ordinary search. Analysis is local/session-only; no paid
model, invented prediction or new privacy scope. TypeScript passes.

## 28 December contact and conversation cards

Eight focused browser scenarios pass (2.1m): compact320px chat and contact sheet,
block/unblock with preserved history, coordinator contact fallback, hidden private
provider errors, password disclosure/validation/change and missing official
contacts. Actual screenshots were inspected. TypeScript passes. All meaningful
authorization, password and dialer/mailto assertions remain after intentional
UI-flow updates; no verification or staff policy is relaxed.

## 28 December map experience extension

Focused map/location unit checks pass, covering fresh/accurate fixes, denied
permission, explicit single foreground fix, delayed cancellation/backgrounding
and disabled services. Three browser cases pass (1.6m): foreground sharing
cleanup, manual pin fallback and locate without silently replacing a public pin.
TypeScript passes. SDK warming makes no hidden tile/geocoder/location request;
no provider or backend settings changed. Full final regression follows the UI
and notification changes; earlier beta.13 evidence remains dated.

## Final main and release verification

Application PR3 merged normally at5a871b4. Academic beta.13/code14 is public;
its tag points to build sourcecdb850e. A fresh unauthenticated public download
matches34,049,351 bytes and SHA25621533E97A45ED8F0C2444068E820EC58C60D7A8AD6F0DE46A3B86BB4D2338328.
GitHub asset digest also matches. Runtime sources equal the recorded build;
closeout changes are tests/docs only. README logo and18 main document links
resolve locally. Older README-only restrictions below are historical, superseded
by the owner's final app merge instruction. Phone tests are deferred, not passed.

## 28 December final PC regression and test-harness fixes

Fresh full unit166/166 and backend394/394 pass; TypeScript/lint pass. Read-only
hosted schema1188/1188 and history39/39 match. All17 staff anonymous boundaries
deny as expected; pilot aggregates stay below review thresholds. Public suite
initially17/19 passed; corrected follow-up2/2 passes, covering all19 scenarios.
A cold first-route compilation exceeded the test budget; only that test budget
was raised to60s. Startup font delay now intercepts resourceType font, because
Expo serves query-based /assets/ URLs. The test verifies at least one font was
held and retains full wordmark/exit assertions. Authenticated staff operations
are excluded from the unconfigured suite, and auth readability assertion matches
the approved14px field style. No authorization or application timeout changed.
Full configured run passed165/167 in32.3m; corrected follow-up passed2/2 in2.2m.
All167 unique scenarios therefore have passing evidence across corrected runs,
not one clean167-case run. The shared-route fixture now isolates both actors in
separate browser contexts and budgets two full journeys. Direct-route tests wait
for cold Metro chunks while asserting protected screens never render before
sign-in. Driver-only route revision and passenger read-only assertions remain.
Fresh final TypeScript/lint pass. Runtime app sources still match APK sourcecdb850e.
Phone tests are
explicitly deferred by the owner for this academic closeout.


## README-only GitHub publication

Owner approved README only on main. PR4 merged with normal history; GitHub
content equals the finalized README, and fetched merge first-parent diff is
exactly README.md. Approved logo is already present on main; document links
explicitly target develop and are locally validated. App code stays develop;
no app PR/release asset is merged or published.


## Medium beta.13 artifact and native closeout

Checked 0.1.0-beta.13/code14 from cdb850e5adcde6c0e0e82f45a8c85ef308f8dc90. Build 5m 57s;
34,049,351 bytes; SHA256 21533E97A45ED8F0C2444068E820EC58C60D7A8AD6F0DE46A3B86BB4D2338328.
APK signature/16KB/standalone/version/permission/4 known server-key checks pass,
same academic certificate. Native install-r/code14 retains the driver, loads own
Ratings without staff controls, opens university support and returns Home.
Fresh TypeScript/lint,3 targeted unit and11 browser scenarios pass. Earlier full
166/394 evidence is retained, not relabelled as a fresh run. Physical call/GPS/
network and private staff acceptance remain manual. See APK_BETA13_HANDOFF.md.


## UI-27 medium component refinement

TypeScript/lint, three targeted call/audio/layout unit checks and six browser
cases pass (1.2m). Browser checks cover outgoing/320px incoming call, narrow
conversation, light/dark sign-in and320px dark Home/Requests with48px navigation
targets and no horizontal overflow. Screenshots inspected; smaller auth layout
keeps Create account above its fixed footer at320x740. Reading/body/input font
scaling and scroll access remain enabled. Backend/auth logic is unchanged; full
166/394 evidence below is from the prior completed regression, not rerun here.


## UI-27 beta.12 artifact/native closeout

Checked source b6a6726db72844a65f9e674e8560842794d84402;0.1.0-beta.12/code13.
Build 12m 16s,34,049,207 bytes; SHA25666FAA196A12F865DCECE7450F6D71149FDC5C8CB1426C4BAE9230EC430F0D4BB.
Signature/16 KB/standalone/non-debuggable/permissions / 4 known server-key checks pass.
Verified AVD 5556 installs-r, confirms version 13 and retains its signed-in driver.
Actual hosted own-profile/Ratings and Requests university-support navigation pass;
own staff controls absent. No private staff MFA/review or physical media tested.
All 166 unit and 394 backend tests, plus 34 corrected browser cases pass; final 14/14 passes.
No app source changed after the recorded build commit. See APK_BETA12_HANDOFF.md.


## UI-27 final source regression

Full unit166/166(53.2s), backend394/394(169s), TypeScript and lint pass. Final
focused browser14/14(4.2m) covers the four initial failures plus OTP signup and
recovery,320px light/dark auth, contained video attachments, shared driver route,
manual/mapped fuel and match sorting/fallback/revocation. With the earlier20
passing cases,34 unique current scenarios have passing evidence. Screenshots of
light/dark sign-in, incoming call, generic banner and result insights inspected.
Two new pure insight cases verify immutable eligible-set sorting and exact cache
account/path/mode/age isolation. Mapped fuel UI confirms no extra map API request
and a retained manual override. Filename casing collision was fixed before final
TypeScript/browser checks. No physical video/HD/moving-GPS/performance claim.


## UI-27 foreground activity alerts

Full unit166/166 and backend394/394 pass; TypeScript/lint pass. Three banner
scenarios pass after correcting the new tests' Home selector: safe exact-revision
conversation opening, baseline/dedup/revocation, and background/resume cleanup.
Initial24-case browser run20 passed; the three incorrect selectors and one call
navigation timeout are explicitly retained in the log. Call timeout recheck and
commute UI tests continue. Initial unit failure was a missing motion-wrapper mock
in the existing audio-choice fixture; corrected targeted6/6 and final166/166 pass.
The first unrestricted parallel backend run was stopped for bounded execution;
only the final completed394/394 result counts. No live configuration/data change.


## UI-27 call and sign-in polish

TypeScript and lint pass. Two geometry unit cases cover bounds/aspects, rotation,
small previews and ended-camera fallback. Twelve browser cases pass (3.4m): ten
existing calling scenarios and two new placeholder/video attachment cases. Web
attachment tests exercise actual DOM elements and targeted detach/containment;
they are layout tests, not decoded media or physical video acceptance.


## STAFF-26 beta.11 artifact and native acceptance

Version0.1.0-beta.11/code12; source6c7d23f488c93604ca474368984bb265602c6d83.
Checked34,030,715-byte ARM64/API24+ APK; SHA256
DFEDF1B4D39B7737908DE318AE77D7D339B282F7D6A3AE442E933125A178CB53.
Release build passes12m49s,933 tasks/45 executed/888 up to date, exit0.
Signature/16KB/non-debuggable5,510,488-byte standalone bundle/package/version/
permissions/four known server-credential exclusions pass. Same academic beta.6
certificate. Existing foreground location/camera/mic retained; no background
location/location-service/storage-read permission or dependency/native change.
An initial shell-quoting error prevented the version bump; the pre-package build
was stopped and corrected before the successful code12 build. During optimization,
only the task AVD was paused to relieve low memory, without wiping userdata.

Console-identified Medium_Phone_API_37.0/5556 restarts and installs-r/code12.
Cold launch4,085ms (one sample, not p95); original signed-in driver Home retained.
Actual native own ride profile/Ratings loads from hosted RPC with no staff
controls. Requests -> Contact university team opens University support, then
returns Home. No application write, staff MFA attempt, document preview or
real review/assignment. Fresh private staff-role and physical-device acceptance
remains manual; browser/SQL fixtures do not substitute for it. Prior GPS/media/
network/institutional limits remain. Beta.10 and public beta.6 preserved.

## STAFF-26: university operations and fallback review

Final full backend 394/394 and full unit 159/159 pass. TypeScript, lint and all
four affected Deno staff entrypoints pass. Nine operations SQL cases, ten fallback
cases and expanded endpoint/client cases cover current scope/MFA, role hierarchy,
self-review, evidence requirements, exact retries, expired approvals, read-only
self profiles, work contacts, rating-field hiding and restriction restoration.
The prior full backend run393/393 passed before the final count refinement;
19 focused guard checks and the final full394 run pass after it.

Seven actual independent PostgreSQL17 staff races pass with blocking observed:
exact moderation retry, competing decisions, revocation before moderation,
exact staff-assignment retry, new reviewer before fallback (denied), fallback
before appointment (serialized), and restriction before seat acceptance (denied,
capacity unchanged). The task-owned no-network container was disposed and the
engine started for this test was stopped only after no containers were active.

Browser evidence: initial26-case staff/support run25 passed, one existing cold
navigation case exceeded its30s total budget. A60s test budget accommodates cold
compilation without changing application assurance or preview deadlines. The
four-case follow-up passes that case, existing password support, revoked-driver
help and the new direct coordinator contact. Final coordinator/global coverage
2/2 passes after cross-university alerts. There is passing evidence for29 unique
scenarios across these runs; this is not one clean29-case run. Eight initial
new operations cases cover university switching, scoped assignment controls,
320px dark rating charts, a confirmed restriction, inline lease expiry, exact
uncertain-write reconciliation, cross-campus payload rejection and read-only
student profile. Synthetic screenshots inspected. No real identity/MFA material
was captured; no actual student approval or staff assignment was performed.

Hosted development: four migrations applied once and four staff bundles deployed.
Independent schema1188/1188 and history39/39 match;20 metadata flags,14 anonymous
RPC denials and three Edge denial cases pass. No live Auth/SMTP/billing setting or
real staff-assignment change. A count-only correction excludes restricted/mismatched
applications from review totals. UI capabilities now hide restoration when the
coordinator cannot lift the original administrator's restriction.

Fresh private multi-role acceptance and real institutional reviewer nomination
remain manual. Existing phone/network/media/GPS acceptance items are unchanged.
The beta.11 artifact and native outcome are recorded separately after build.

## MAP-26 beta.10 artifact and native check

Source ade2c8eba327a99092390f2c21587743e978bb27, version0.1.0-beta.10/code11.
Build passes in6m21s,933 tasks/45 executed/888 up-to-date, exit0.
APK33,987,303 bytes; SHA256
F011049FD7C1E56F9E729C8776E72B732F4A0D30966776DADA8ED81DEE853113.
Signature/16KB/non-debuggable5,467,076-byte standalone bundle/ARM64/API24/
package/version and four known server-key exclusion checks pass. Same beta.6
academic certificate; existing foreground camera/mic/location only. No new
background location/location-service/storage-read permission or dependency.

Install-r on the console-identified task AVD5556 retains signed-in synthetic
Home. Installed code11 and launch pass (921ms single wait, not a p95 result).
Actual native public Lahore/Kasur lookup, road geometry, driving estimate,
muted alternative and no passenger route controls pass. Initial harness sent
Back after selection had dismissed the keyboard, leaving Home before the
assertion; corrected harness passes. No application change was required.
Returned Home without searching available rides, publishing or booking.
Two-view browser synchronization below uses fixtures. Native active-trip
rendering and real two-account/moving-phone acceptance remain open; private
browser sessions are not yet prepared. No physical-device claim.

## 26 December: shared driver-controlled live routes

Full unit suite: 155/155. Full backend suite: 372/372, including 16 shared-route
SQL cases and six Edge-handler cases. TypeScript, ESLint and Deno checks pass.
Two independent PostgreSQL-session races pass: simultaneous participant
initialization serializes, and a route selection waiting on trip completion is
denied after the lock. No authorization bypass or service-role client access.

Full ride browser regression: 35/35, covering a canonical route across two views,
driver selection/revision propagation, read-only passenger UI, one initializer,
private-GPS exclusion, trip start/complete, prior calendars/booking/location UX.
The earlier focused run had one stale lifecycle expectation: the map now opens
automatically after start. The test closes it before completing the trip; the
final full run passes. These browser scenarios use synthetic provider fixtures;
they do not establish real two-account phone synchronization.

Development deployment matches 1,156/1,156 contracts and 35/35 migration versions.
Twenty metadata checks, ten anonymous RPC denials and the Edge anonymous denial
pass. The expiry job ran successfully. Only the new migration/function and guarded
migration metadata were applied; Auth, SMTP, staff roles and billing unchanged.
Canonical geometry uses public published pins, never private GPS. Existing ORS
quotas remain enforced; cached snapshots need no provider call. Alternative
failure retains the valid recommendation, with no invented road geometry.

Source commits: 305dc79 (planning UI), e0953e4 (server authorization),
991fdad (live client), ade2c8e (beta.10 packaging). Native build/acceptance follows
in the artifact handoff. Physical two-device moving GPS, permissions, background
resume and coverage/weak-network acceptance remain manual checks.

## UI-26 beta.9 artifact/native acceptance

Sourcef8bc92a0249be10dba6e4e39a502ecddb3e471d0; version0.1.0-beta.9/code10.
Build8m18s,933 tasks/45 executed/888 up-to-date, exit0. APK33,965,099 bytes;
SHA256 EE12DA033BE3699AEE2976C66F3A85FF4B06FD16E7B5AD0EFD9ABF04D8E5EC08.
Signature/16KB alignment/non-debuggable5,444,872-byte bundle/ARM64/API24/package/
version/four known server-key absence pass. Same beta.6 certificate; no background
location/location-service/storage-read permissions. Existing camera/mic/location
remain. No dependency or native-module change.

Preserved task AVD5556 installs-r/code10 and retains synthetic driver Home. Native
calendar advances month, confirms15/01/2027 and hardware Back after selecting20th
preserves15th. Dark calendar inspected; returned Home. No ride search/publication,
account or backend setting change. One cold launch2349ms, not p95. Initial preview
warm requests timed out while the release optimizer and emulator competed for
memory; task-owned preview/AVD were closed and reopened without a wipe. Final
localhost root/rides return200. Browser/unit evidence below; no physical test claim.

## UI-26 calendar selector

TypeScript/lint and full unit151/151 pass, including five date tests for leap
years, invalid days, display/ISO round trips, Pakistan midnight/year boundaries,
Monday-first month grids and inclusive limits. Relevant browser regression13/13
passes: calendar, invalid driver dates, ride publication/request, reviewer expiry
and approval checks, private preview expiry and bounded staff assignment. Final
calendar follow-up covers confirmation/cancellation, month/year jumps,48dp targets,
320px dark list/no overflow/background close, licence selection without writes,
ISO reviewer values without approval bypass and staff90-day bounds. No backend
or authorization logic changed. Final visual review verifies light grid and dark
narrow layout with persistent month navigation. Updated APK/native check passes as recorded above.

## MAP-26 beta.8 artifact and native acceptance

Standalone build6m43s,933 tasks/45 executed/888 up-to-date, exit0. Source
07a950d4e91da7a28b8f185ec938bbcf61bbf28a; version0.1.0-beta.8/code9.
APK33,953,079 bytes; SHA256
B9D6A999F2207538459F0AE1A318672CA65B910D19703378032C8AE8C6EAC9FE.
Signature,16KB alignment, non-debuggable5,432,856-byte standalone bundle,
ARM64/API24/package/version and four known server-key absence checks pass.
Certificate matches beta.6. Foreground location/camera/microphone present;
background/location-service/storage-read absent. Production web export passes.

Install-r on the console-identified Medium_Phone_API_37.0 task AVD (now5556)
preserves the synthetic driver and opens Home; installed code9 verified. Warm
launch1092ms is one observation. Native public start/destination suggestions,
automatic real road summary and shortest switching pass. Dark native roads,
labels and route inspected with Hardware GPU. Returned Home without selecting a
vehicle or publishing. The first automation attempt did not reach the form;
retry used actual EditText labels and passes. No application code was changed.

Approved-session PC real gateway acceptance passes, including reverse naming
and route recalculation, without publishing. One full university-name query had
no Pelias result; a public Lahore area succeeds. Coverage is not guaranteed for
every university; map/landmark selection remains available. No physical moving
phone/two-device GPS, fresh permission UX, background tracking or live-traffic
acceptance claim. Existing SVG-chain dependency advisories remain documented.

## Integrated place and road routing - 25?26 December2026

TypeScript/lint pass; unit146/146 and backend350/350 pass. The gateway's eight
handler cases cover live-auth/current approval, exact CORS, request/response
bounds, quota/no-key failure, fixed-host Pakistan lookup, exact-pin reverse
naming, true shortest/fastest preferences and redacted errors. Five database
budget cases cover service-only grants, current approval, burst/minute/user/day
ceilings and private counter denial. Independent PostgreSQL17 races pass2/2,
with observed locks and exactly one final slot consumed; isolated container
removed. Deno check passes with pinned SDK/lock. Development schema1122/1122,
15 metadata flags/seven anonymous RPC denials plus Edge anonymous denial pass.

Corrected full ride browser run27/27 passes, including suggestion-to-pin,
automatic fastest/shortest summaries, option-switch request reuse, editing clears
old pins, coordinate-based authorized discovery and existing booking/GPS flows.
Initial run23/25: one cold Metro bundle timeout and one duplicate-label fixture;
corrected run is clean. A four-case follow-up also passes, including delayed
reverse lookup versus new selection and background-before-debounce suppression. The Expo test server needed explicit task-scoped shutdown
after all cases; runner then exited0. No physical GPS/HD/performance claim.

Live service-key provider smoke tests pass on the current HeiGIT host: forward2
results, exact-pin reverse, fastest61 road points/4.2265km/359.8s and shortest60
points/3.8787km/579.3s. The retired ORS host first returned410; primary provider
migration documentation confirmed its replacement. Eight handler tests/Deno and
deployment/anonymous denial pass after the correction. Existing native MapTiler
also passes: forward5 results, exact reverse pin, fastest102 points/4.677km/
917.711s and shortest120/3.896km/1062.313s. Each sample uses only public Lahore
landmarks; no user GPS/session/booking was sent. CORS preflight204 allows exactly
localhost8083. Approved-session PC acceptance passes: suggestions select pins, automatic two-mode
roads return200, switching reuses the comparison, map reverse fills the field
and a moved pin recalculates both routes. Returned Home without publishing.
History34/34 matches after guarded, schema-verified bookkeeping via SQL API;
normal migration-repair connection failed. No DDL was replayed.

Owner confirmed ORS Standard free/no billing. Server key configured privately;
provider, browser and native acceptance are recorded here.

## MAP-25-APK - 25 December2026

Final beta.7/code8 sourcecdc49fe is built successfully: cold36m56s (901 executed)
and incremental3m43s (25 executed),933 tasks each; final wrapper exits0. APK
33,938,099 bytes, SHA256 D6DA2B5461AB152B6A2D9F38E747B905279AA7D93795D4B49E3FDE5E11BD2472.
Signature/16KB alignment/standalone5,417,876-byte bundle/API24/ARM64/package,
non-debuggable and three known server-credential absence checks pass. Certificate
matches beta.6. Foreground location present; background/location-service/storage
read absent. Public fingerprint parser corrected for current V2 Signer output.

AVD install-r preserves signed-in Home and confirms code8. Cold launch5010ms
is one observation, not a performance distribution. Real native dark basemap
roads/labels render correctly with Intel Hardware GPU. A comparative SwiftShader
run showed blue label blocks, resolved by the host renderer using the same APK.
Screenshots inspected; no private documents/codes captured, no ride published,
no GPS shared. Physical two-device GPS/native route/permission accuracy stays
unverified. Localhost final source returns200 without the earlier module error.
Hosted metadata13 flags, including an actual recent expiry-job success, and six
anonymous denials pass; existing1093 schema/33 history comparison is retained.

The earlier full unit143/143 and backend336/336 pass. Final targeted location12
includes the added public-map separation case; final route/location8 covers the
duplicate-stop guard and plain-language/attribution correction. No new full144
unit or337 backend run is claimed. Four real races and25 ride/two communication
browser scenarios have passing evidence across the documented runs.

## MAP-25-INTEGRATION - 25 December 2026

Full unit143/143; backend336/336 then location12/12 including an added public-map/
GPS separation case. TypeScript/lint pass. Hosted12 metadata/six anonymous denials,
schema1,093/1,093/history33/33 match. Four actual independent PostgreSQL races
pass with observed blocking: Stop/late update, new lease/old Stop, completion/
waiting write and final route slot. Test-owned containers disposed.

Browser initial ride20:17 pass/3 fail. Cold route assertion now bounded30s after
observed bundling; fixed inline cleanup closing expanded map. Focused8/8 covers
all failures and GPS consent/publish/close/background/revocation. Final3/3 covers
actual canvas start/end publication with shortest preference, private chat
refresh and incoming call decline. Passing union25 ride plus2 communication
scenarios, not one clean25-case run. Synthetic planner screenshot inspected.
No physical GPS, battery, background or Android routing acceptance implied.

## MAP-25-ROUTES - 25 December 2026

26 route/map/client cases pass, including public plan exact retry, invalid-plan
rollback, cross-campus/current-approval denials, direct-table/helper denial,
daily/global quota enforcement, geometry/summary whitelist, direct request mode
and failure redaction. Synthetic MapTiler route200 confirms current entitlement.
No private GPS was sent. The full unit run135/135 also passes with the new
location hint separation. Hosted migration and browser integration follow.

## MAP-25-BASE - 25 December 2026

TypeScript/lint, map unit3/3 and full web static export pass. Synthetic direct
Free MapTiler shortest route200/1.565km/328.454s, one valid coordinate-array leg.
No real GPS, hosted database, permission or physical-device pass is claimed.
Pinned MapLibre web5.24.2 avoids a separately hosted worker; lazy import keeps
SSR free of browser-only WebGL evaluation. Rendering acceptance follows inline
map integration. npm reports seven existing SVG/tooling-chain advisories;
dependency audit has no MapLibre/Expo Location advisory entry. Retain this
limitation for security review rather than applying unrelated major upgrades.

## STAFF-BOOTSTRAP-02 - 15 December 2026

Existing staff-workflows, handler and access suites pass25/25 (6.9s), covering
signed/online MFA, role/scope boundaries, coordinator aggregates, system staff
management and private evidence denial. Hosted preflight verified both supplied
accounts confirmed/eligible, separate from students and without assignments.
One active established reviewer scope matched the existing test students.
Trusted SQL transaction rechecks/locks accounts and scope and uses the normal
staff-role serialization lock. It creates only audited14-day staff assignments.
Retry path does not extend expiry or duplicate audit. Independent hosted read
confirms exactly one active/unexpired, correctly scoped and audited assignment
per account. No passwords, emails, authenticator material or private documents
were retrieved. User account identifiers stay in ignored local setup only.
Live TOTP setup/workspace acceptance requires the owner's private interaction
and has not been claimed. No client or permission-policy changes or new APK.

SPLASH-01 completion: beta.3/code4 builds in23m25s; signature,16KB alignment,
standalone bundle, ABI/API/permissions and three known credential absence
checks pass. Full certificate matches the preceding beta. APK bytes33,717,116;
SHA256 F986467B804CFB8ECDF3D0FAA9688AD0303E705B06EAE847AAAAA19E91D71431.
Native background/artwork names are present in the compiled resources dump.
Installed code4 and opened Home with retained session/data on the existing
Android37 AVD (ARM translation launch only). Initial installer wrapper treated
an unavailable process exit value as failure; stdout said Success and package
metadata confirmed code4, so did not repeat installation. Initial capture was
before launcher transition; later captures show signed-in Home. Do not claim
frame-by-frame absence of flash or physical-device acceptance from these
timing samples. Source theme bindings and compiled resources validate the
replacement of the white template; user should install this new APK.

## SPLASH-01 native launch correction

Confirmed generated splashscreen_logo.png is Expo's gray template and native
splash background is white. Persistent config plugin replaces theme references
with a dark branded layer-list on API24–30 and branded system splash attributes
on API31+. Activity base background matches the React startup canvas. Successful
prebuild produces both resources; copied logo SHA256 matches the original.
TypeScript/lint and diff checks pass. Beta.3/code4 APK build and cold-launch
acceptance follow; the existing beta.2 binary is unchanged.

## SUPPORT-01 campus reviewer contact - 15 December 2026

Full backend312/312 passes (48.8s). Final focused17/17 passes after stronger
email/DNS/phone validation. New SQL tests cover own-campus published-only
reads and withholding private account data. Tests deny anonymous/direct access
and require trusted MFA with an owned assignment. They cover coordinator and
system administrator denial, expiry/revocation,
inactive campus, unpublished contact, idempotent audit and invalid inputs.
HTTP tests verify signed actor derivation, forged-authority rejection and
response field whitelisting through the existing staff endpoint.

Related browser27/27 passes (3.4m): auth10, profile5, staff workflows7 and new
support5. Final8/8 (51.6s) rechecks support5 plus narrow profile/portal/call
identity. After contact-loading cleanup, final3/3 (1.4m) rechecks student
contact rendering, empty state, email URI routing and explicit error reload.
Mail opening is intercepted; no real email/call is sent. Publication/hiding,
uncertain-write lock and revoked staff access use synthetic fixtures.
Settled320px support/profile and complete startup logo renders inspected.

Final TypeScript/lint pass. The initial focus-hook dependency warning was
removed; the first effect refactor tripped synchronous-state lint, corrected
by setting refresh state in the user action instead. No lint rule suppressed.
Final Android JS export passes with6.5MB Hermes bundle after loading/layout
cleanup. No new APK/device test claim. Deployed staff support and student
contact RPC both return401 without a session. Initial inline smoke command
had a Windows quoting error; a file-based script passes without logging keys.

Development migration installed, ten metadata permission flags pass, complete
schema1020/1020 and history30/30 match. Initial catalog preflight needed an
OID-based lookup instead of private-schema name resolution; default hosted
write required explicit CLI --yes, and function deployment uses installed
CLI3 --remote syntax. State was checked before every retry; DDL was applied
once. The timed-out deployment approval succeeds on its permitted single
retry. No privileges broadened, contact published or staff assignment changed.

## UI-CLEANUP-03 branding and profile - 15 December 2026

Controlled-font startup render test also passes in10.5s: complete400:152 art
stays visible during loading, then Welcome opens. Screenshot inspected.

Entry13/13 passes in55.1s, including reduced-motion startup, complete compact
mark dimensions and no replay on route navigation. Profile/verification9/10
initially pass; narrow check exposes missing ARIA progress values in RN Web.
Added explicit web values alongside native accessibilityValue; focused rerun
passes in13.2s. Final support/profile regression also rechecks the fixed case.
Added modal-detach wait so screenshot captures the settled profile. Labels,
email/name input values and progress align; necessary scrolling remains.

TypeScript passes. Initial lint rejects Animated refs read during render;
stable useState values fix it, then lint passes. Android JavaScript export
passes,6.5MB Hermes bundle; this is no APK/native-launch claim. Inspected full
Figma contexts/screenshots for98:4553,98:4479 and97:4499; downloaded unchanged
wordmark/compact/icon exports locally and checked400×152/84×84/1024×1024
dimensions. Asset provenance is in assets/branding/sathchalo/README.md.
The one timed-out logo-download permission review succeeds on its permitted
single retry. No logo paths redrawn or new dependencies installed.

## AUTH-09 distinct account entry - 15 December 2026

Entry browser12/12 passes in1.5m: separate welcome destinations, back behavior,
switch links, unconfigured Google denial on both screens, 320px dark signup,
official Google artwork, touch targets, theme persistence and keyboard scrolling.
Inspected signup at320px; no horizontal overflow and both actions stay visible.
Configured-auth10/10 initially passes; after keeping attempt errors local to
each screen, final10/10 passes in54.6s, including stale-error checks in both
switch directions. Mocked Google PKCE success from each route reaches Home
with no student approval; provider denial performs no exchange. Existing
password change/sign-out, disabled Google and standalone callback cases pass.
All browser provider requests use synthetic fixtures, not live credentials.

OAuth unit7/7 and final TypeScript/lint/diff checks pass. Initial TypeScript
check found the newly added route absent from Expo's ignored generated index;
normal server startup regenerates it, then both static runs pass. No casts,
manual generated-file edits or configuration bypass. Logs are ignored files
.cache/sign-up-entry-tests.log and .cache/sign-up-auth-final.log. Existing
OAuth/domain hooks, callback redirect and server approvals are unchanged.
No native rebuild, new APK, live Google login or media test claimed here.

## UI-CLEANUP-02 - 15 December 2026

TypeScript, lint and diff checks pass. Broad chat/portal/configured-auth/
notifications run: 29 passed, one pending-portal case ended with a missing
trace ZIP during browser-context cleanup. A mistakenly overlapping Playwright
invocation cleaned the shared output directory; it was refused by the occupied
test port. This is a test-run orchestration failure, not a claimed product pass.
After the broad run ended, a sequential focused run passes all seven cases,
including the affected pending-portal case. Thus all 30 distinct broad scenarios
have passing evidence across the runs. Logs: ignored .cache/ui-cleanup-chat-tests.log
and .cache/ui-cleanup-chat-final.log.

Final seven cover incoming private hints/read/send, identical-UUID uncertain
retry, narrow chat/Inbox, password/support controls, pending Home entry,
contained navigation pills and outgoing-call identity/cancel without media.
Broad checks also cover blocking/revocation, reconnect recovery, notifications
and Google/password account behavior. No live identities or media used.

Inspected dark 320px chat and Inbox plus Home/Requests screenshots. Name and
preview truncate within their column, timestamps align separately, the message
list scrolls without indicators and the composer stays below it. Chat removes
the appearance control to preserve name/call space. Selected icon pill stays
inside each tab, and minimum 48px interactive targets remain tested. Student
and driver support routes retain existing authorization. Essential errors,
driver safety and uncertain-action recovery remain. No backend changes, APK
rebuild, Figma mutation or new native/media acceptance claimed by this pass.

## UI-CLEANUP-01 - 15 December 2026

TypeScript/lint and diff checks pass. Portal11/11 passes in1.9m. Entry9/10
initially, with first welcome timing out before Get started during concurrent
cold bundling; isolated welcome rerun passes in17.2s. All10 distinct entry
scenarios therefore pass, including centered48px icons, readable spacing,
theme persistence/system setting and keyboard-sized scrolling. No blanket
timeout increase. Existing palette assertions updated to rgb(7,14,12).

Initial screenshots caught appearance fade still transitioning and Requests
bundling; added explicit modal-detach/route-ready waits. Narrow dark rerun
passes23.3s; visually found Offer label wrapping. Button side padding12px fixes
alignment, final narrow rerun passes17.7s. Settled Home/Requests renders inspected.
Body/label typography unchanged; tab targets52px, actions/inputs at least48px.
Existing How it works test now exercises the modal. No backend/security change.

Inspected owner forward logo and rendered Figma dark Home. Updated four existing
Dark semantic variables only and read back exact RGBA values; brand mint/logo
geometry preserved. Figma mutation and initial test launch each hit permission
review timeout; their permitted single retries succeed. No new paid library,
generated logo or inaccessible approval bypass. Shared app styles/copy updated;
no new APK/native/media acceptance claim.

## BETA-01 final build and publication - 15 December 2026

Committed sourcea17b9d2 builds in21m40s (933 tasks,901 executed). Version
0.1.0-beta.1/code2, ARM64 APK33,677,024 bytes; bundled code5,293,712 bytes.
SHA256 5CEE5523344D9B7FF90C2A7D8497B7DBC72C735F961F426347C673C254C43D55.
Signature,16KB ZIP alignment, single requested ABI, package/API24, camera/mic,
no location/storage-read and absence of three configured server credentials
pass. Certificate matches retained preview; no APK or key committed.

Actual private Google sign-in succeeds; labelled app Home observed. Hosted
aggregate audit confirms verified matching Google identity and no student
auto-approval/staff assignment. No email/name/session/code retrieved. Prior
direct public signup denial403 proves actual before-create rejection wiring.

Emulator streamed install stalled with old version1 unchanged. Only its scoped
ADB client stopped; non-streaming attempt also waited. Ordinary ADB reboot
failed to return; stopped only those task-owned clients. Graceful console kill
and cold start of the same AVD, no snapshots/wipe/uninstall/security bypass,
restores installer. Same-certificate non-streaming update succeeds; version2
and Home/Find/Offer restore with data retained. This test uses ARM64 translation
on x86 for launch, not fresh matching-ABI media/performance acceptance. Existing
x86 preview is retained separately. Native Google phone acceptance remains.

Published GitHub prerelease v0.1.0-beta.1 at owner request, target exactlya17b9d2.
Server asset digest matches; refreshed post-publication URL then downloaded
publicly,33,677,024 bytes and exact SHA256 verified. Initial draft asset URL had
an untagged placeholder; final actual tag URL is verified and used in handoff.
No main merge, production rollout, store fee or new paid resource.

Final synthetic PostgreSQL dump/restore passes52 identical tables, RLS/campus/
private denial, exact retry and seat restoration; disposable data removed.
This includes new Google policy/reservation tables and synthetic Auth fixture,
not hosted Auth/Vault or Storage binary backup. Pilot aggregate4 accounts,
2 profiles,9 rides,6 bookings,14 objects281091 bytes, db19265203 bytes; zero active
calls/push devices, deletion off. Source history scan92 commits has zero leaks.
Full client118/backend304, two new Google races alongside prior38, configured
browser8/8, final account support2/2, entry10/10, static checks/schema999/history29
remain recorded. Poor-network calling, HD/p95 and remaining physical/policy
acceptance remain openly documented, not passed by this beta.

## AUTH-08 client and beta candidate - 15 December

Full client118/118, TypeScript/lint pass. Configured-auth browser8/8 (1.0m),
then two affected Google/password support scenarios2/2 (33.2s), entry/layout
10/10 (51.1s) pass. Actual SDK generates S256 challenge; fixture token exchange
must present its matching verifier. Popup denial, disabled gate, standalone
callback rejection/scrubbing and in-memory-only browser tokens tested. Google
account support omits the current-password form; provisioned management works.

Owner confirms hooks, redirects and provider setup. First live check still
reported Google off; no gate change occurred. After owner saved the toggle,
public settings show Google/password enabled. Direct synthetic password signup
returns403 with the intended hook message and no session; application Google
gate then enables. This proves actual rejection wiring, not a successful real
Google login. No real credential or callback code was read/exported.

Expo browser module58.1.0 matches the installed SDK's bundled module map. Online
expo install --check recommends newer versions for eight existing baseline
packages (Expo, dev-client, file-system, router, SecureStore, status-bar, RN and
screens). Preserve the tested baseline at feature freeze; record this advisory
and verify the actual native build. Earlier sandboxed compatibility request
failed with EACCES; network-enabled check returned the recommendations. No
incompatible upgrade or billing change. Native beta build/launch/live private
Google acceptance and release are pending.

## AUTH-08 server - 15 December 2026

University Google policy: ten focused SQL cases and full backend304/304 pass
(38.8 seconds). Two actual independent PostgreSQL races pass: concurrent final
pilot-slot reservation and identical retry. Initial helper failed before its
assertion because parsed was declared later; moved the existing parser before
the first test, rerun passes and test-owned container is disposed.

Applied migration20261215000100 to development with Google gate disabled.
Thirteen hosted metadata flags pass. Initial read-only check intentionally
could not execute the private validator; no grant was broadened. Replaced that
probe with metadata-only checks and independently compared all999 local/remote
schema contracts with zero differences. Official bookkeeping records29/29
already-applied migrations, without DDL replay. Live provider check: password
enabled, Google still disabled. Owner configures the new free Auth hooks and
exact callbacks. No real university Google account/session created yet.

Client draft:118/118 unit, TypeScript/lint and8/8 configured auth browser pass.
The first browser run reached Home and passed actual PKCE exchange but used an
obsolete student-verification button label; corrected to Apply for student
access, all8 pass in1.0m. Native browser module58.1.0 is pinned; Expo install
could not edit dynamic config, so its plugin was added explicitly. Client
integration/native beta verification follows as a separate logical task.

Last updated: 15 December 2026 (Asia/Karachi). Dated entries below retain historical evidence.

## FCM-02B dispatch evidence — 13 December

FCM-03 client evidence (same date): unit 87/87, TypeScript/lint and nineteen
distinct auth/portal/inbox browser scenarios pass across initial and focused
rerun; two initial thirty-second timeouts occurred while the native build was
running and passed unchanged after it completed. Local standalone ARM64 build
passes (20m31s), with the notification module and Firebase resources processed.
APK signature/alignment/known-private-key scan pass; 33,543,037 bytes, SHA256
AD2166351795F13CD666D13B9189A1595CB99E728BF3BB31CD22DB1148105C3A.
Install-over-existing succeeds with matching test certificate and retained
approved Home; Phone alerts renders. Native permission/send/receipt is not yet
passed. Six moderate dependency advisories remain in the existing SVG tooling
chain; no automatic breaking dependency upgrade applied. Untrusted SVG uploads
are not accepted by the verification pipeline.

- PASS: backend 254/254, including nine SQL dispatch, six HTTP worker and three scheduler cases. Scheduler tests execute the production tick against isolated managed-extension stand-ins; no real network or credentials.
- PASS: independent PostgreSQL 17.12 races 29/29, including one-use competing claims, duplicate preparation and opt-out committed during preparation; observed blocking on separate connections. Disposable network-isolated test container removed.
- PASS: notification browser 4/4 including call update → authorized chat without media admission. Fixture assertions passed; scoped process cleanup was needed for Windows web-server teardown, then runner exited zero.
- PASS: TypeScript/lint, Deno worker entry check and two-file lint; scheduler cold-start-proof regression also passes after review.
- PASS: additive development migration, private secret upload and worker deployment; scheduler metadata 10/10, anonymous/function denials 7/7 and bounded disabled warmup. Google OAuth authenticated; zero delivery receipts, zero messages sent.
- NOT RUN: native FCM permission/token lifecycle or device receipt. Push remains disabled; no physical-media, HD, p95 or release-ready claim.

## Evidence rules

FB-01 (13 December): feedback SQL 8/8, actual-client/SQL 3/3, real PostgreSQL
feedback races 3/3, client unit 90/90 and static checks pass. Browser suite first
passed 26/28; two driver cases exposed duplicate status labels. Removing the
redundant labels fixed both, and focused four-case reconciliation/denial/driver
rerun passes. All 28 distinct affected scenarios passed. Hosted metadata 10/10,
anonymous denials 4/4 and both additive migrations pass. Full local backend
278/278 includes the separate staff draft awaiting publication/deployment.
Native feedback, real counterpart submission and final APK remain acceptance work.

FCM-04 progress: actual emulator permission declared/granted, app On state and
one private current installation observed, zero send receipts. Denial choice
was not observed; denial and actual FCM send/OS receipt remain NOT PASSED.

PASS requires an actual executed check and observed result. NOT RUN means it was not executed. BLOCKED identifies a missing prerequisite. Documentation inspection is not a backend, native-build or media test.

## Baseline evidence

| Check | Result | Evidence / limitation |
| --- | --- | --- |
| User UI approval | PASS | Explicit message recorded in PROJECT_STATUS.md; approved Figma V1.0 |
| Workspace preservation | PASS | Original handoff files retained; no existing root/handoff .git found |
| Node / npm / Git | PASS | v24.11.1 / 11.19.1 / 2.52.0.windows.1 commands executed |
| Java availability | PASS | Java 26.0.2.1 available; not an Android compatibility pass |
| JDK 17 / Android SDK / adb | BLOCKED | Not found in inspected paths/PATH; Java 26 is not assumed compatible |
| GitHub account and repository creation | PASS | Existing authenticated account Hassaan-Ahmad906 verified; unused name checked; private repository creation confirmed |
| Git baseline commit / push | PASS | 254408e pushed to main/develop and both remote SHAs read back |
| Scaffold/typecheck/lint/Expo doctor | PASS | Expo 58.1.0 entry workspace; tsc and Expo lint pass; Expo Doctor 20/20 |
| Local Android development build | BLOCKED | Missing toolchain/device evidence |
| Configuration and documentation review | PASS | 13 baseline files present; 11 local Markdown links resolve; copied spec/master hashes match; four public env values empty; credential-pattern scan has no matches |
| Ignore policy | PASS | 13 checked paths: secrets, source Word file, generated native/build output and tool cache ignored; source, lockfile and migrations remain trackable |
| Staged whitespace review | PASS | An extra final blank line in copied UI_BASELINE.md was removed; git diff --cached --check now passes |

## Product acceptance

All application tests T01–T27 are NOT RUN. The Figma design coverage is in UI_BASELINE.md. No application acceptance test has passed merely because a screen exists.

Prioritize meaningful automated checks for:

- Required/duplicate identity, expiry, suspension, campus isolation and private evidence access (T01, T08, T12, T15–20).
- Publication validation, duplicate requests, concurrent final-seat acceptance, idempotent cancellation and driver cancellation (T02–07).
- Post-completion rating eligibility and deterministic eligible-ride ranking/contribution calculations (T09–10).
- Service fallbacks, non-map access and complete synthetic journey (T11, T13–14).
- Participant authorization, reconnect/deduplication/unread and block/suspension revocation (T21–23, T27).
- Acceptance/decline/timeout/control/token behavior, camera/mic denial and safe background handling (T24–26).

## Physical-device measurement template

Record date, build SHA, two device models/Android versions, network conditions, trial count, failures and raw timing evidence. Compute p95 chat delivery and accepted-to-connected call setup only from real measurements. Record negotiated video resolution/packet loss and weak-network audio fallback. Five-minute cap, two participants and active revocation require real enforcement tests.

No latency, HD resolution, call success, push delivery, migration, RLS or security metric is currently measured. Signed APK and release acceptance remain NOT RUN.

## APP-01a: entry UI and browser validation

Executed 30 November 2026 on this Windows PC, installed Chrome, viewport 393 × 852 and a smaller 320 × 640 viewport. This is an independently validated UI/workspace slice of APP-01; the full Android-native acceptance criterion remains blocked.

| Check | Result | Actual evidence |
| --- | --- | --- |
| Exact dependency and lockfile consistency | PASS | All direct versions are exact; lockfile root matches package.json |
| TypeScript | PASS | npm run typecheck exits 0 after explicit Node test-tool typings were added |
| Lint | PASS | npm run lint exits 0 |
| Expo Doctor | PASS | 20/20 checks, exit 0; not a native build test |
| Web export | PASS | Metro export produced welcome/sign-in and framework internal routes; final source export rechecked before commit |
| Dependency audit | PASS | Initial three moderate entries traced to one minimatch advisory; scoped patched override installed; npm reports zero vulnerabilities |
| Patched Expo fingerprint integration | PASS | Android fingerprint API completed with 31 sources; Expo stack was not downgraded |
| Chrome entry flow | PASS | Final run: 5/5 tests passed, 36.7 seconds, exit 0 |
| Visual review | PASS | Welcome/sign-in screenshots compared with retrieved Figma renders; banner width corrected; no complete-UI raster used |
| Static assets and typography | PASS | Six nonempty local SVGs; route 345 × 285, sign-in icons 24 × 24, rendered Manrope family asserted; no temporary runtime Figma URLs |
| Android native build / emulator | BLOCKED | Android Studio/SDK/JDK 17 not yet configured or validated |
| Real authentication / ride functions | NOT RUN | Backend integration is not implemented; sign-in remains restricted |

Browser scenarios:

1. Welcome and original route asset render; Get started opens sign-in; password is masked; back returns; product font and active-screen asset sizes match.
2. Empty provisioned login shows email/password requirements and stays on sign-in.
3. Valid-looking synthetic credentials cannot grant local verified access and make no external HTTP request.
4. Google entry stays restricted until integration exists.
5. Narrow viewport keeps entry actions reachable without horizontal document overflow.

QA fixes: an initial asset-count assertion included a retained inactive navigation screen; it was scoped to the active sign-in screen. The first sandboxed test run needed its own Metro helper stopped after successful cases; the final normal-permission run cleaned up and exited successfully. These are UI-test/tooling observations, not backend authorization results.

Local evidence is under ignored .cache/ui and test-results. No real credentials or identity data were used. The native gate, two-physical-device media measurements and T01–T27 remain outstanding.

## Verified collaboration handoff

- APP-01a commit 3f3386386c76cd9c02f629f3e686a57514c9cf4d was pushed to develop and the remote SHA matched.
- Draft PR #1 was confirmed open with that implementation SHA and main as its base; no merge was performed.
- The running localhost PC preview returned HTTP 200. This confirms local serving, not native Android or provider integration.
- Preview startup in the managed sandbox used the bundled React Native DevTools fallback after an outside-workspace cache write was denied. The application continued serving normally. Normal-permission UI tests passed and cleaned up their own Metro process.

## UI-02: compact layouts

Executed 1 December 2026 on this Windows PC with installed Chrome. TypeScript and lint exit 0. All seven browser scenarios pass in 33.9 seconds, exit 0. The original five scenarios still pass, including reference-size asset dimensions and restricted authentication behavior.

| Responsive check | Result | Actual evidence / limitation |
| --- | --- | --- |
| Compact welcome and sign-in | PASS | At 320 × 640 both content areas have at most 1 px vertical overflow; actions and account-access row are fully in the viewport |
| Reduced-height sign-in | PASS | At 320 × 420 content can scroll, password can enter the viewport, action stays fully visible and at least 48 px tall |
| Compact visual review | PASS | Inspected welcome-320.png and sign-in-320.png; readable labels, no overlapping controls, 52 px actions |
| Figma guidance | PASS | Review guide 22:106 updated and rendered; 128 descendants, including 38 text nodes and 36 component instances; no image fills; edited text retains Inter/Manrope |
| Actual Android keyboard / increased system font size | NOT RUN | Browser height reduction is a layout simulation only; Android toolchain/device gate remains open |

The existing preview occupied port 8081. Stopping that owned process returned a PowerShell error, so the successful run used an ignored alternate configuration on port 8082 with the same test suite and app. Initial port-conflict attempts executed no test scenarios; only the subsequent seven-test run is reported as passing. Local screenshots and the temporary configuration remain ignored under .cache.

## ENV-01a: reproducible Android configuration

Executed 1 December 2026. The first prebuild succeeded but reported the missing expo-system-ui module and showed template backup/storage defaults. Configuration was corrected and the compatible module installed at exact version 58.0.7. The final prebuild exits 0 without that warning.

| Check | Result | Actual evidence / limitation |
| --- | --- | --- |
| Native generation | PASS | expo prebuild --platform android --no-install completed; generated directory remains ignored |
| Backup and storage manifest | PASS | Parsed generated XML: allowBackup=false; both legacy storage permissions have tools:node=remove |
| Compact keyboard configuration | PASS | Generated MainActivity has adjustResize; runtime keyboard behavior remains NOT RUN |
| Approved light appearance | PASS | Generated expo_system_ui_user_interface_style resource is light; runtime appearance remains NOT RUN |
| TypeScript / lint | PASS | Both exit 0 after the native configuration/module change; telemetry disabled for the managed environment |
| Expo Doctor | PASS | 20/20 checks, exit 0 after the dependency change |
| Exact dependencies / audit | PASS | Compatible module pinned at 58.0.7 with lockfile; install audited 820 packages with zero vulnerabilities |
| Tool installation | BLOCKED | SDK timeout and stopped partial JDK transfers; no checksum-verified archives or installed SDK/JDK 17 |
| Android compilation / emulator | NOT RUN | Prebuild generates files only; missing toolchain prevents claiming APK/device success |

The last browser suite passed 7/7 before this native-only configuration change. It was not repeated because no screen source changed afterward. Download cache and generated Android source are ignored; no secrets or real identity data were used.

## UI-03: revised spacing, Google branding, themes and call review

Executed 1 December 2026. TypeScript and lint exit 0. Final Chrome run: 11/11 passed, 35.9 seconds, exit 0. It covers original entry restrictions, readable 16 px input text and separated fields, full-size original assets, local Google logo and Google Sans font, visible actions with necessary scrolling, explicit dark/light choice, persisted browser preference, system appearance changes and centered caller/control interaction in the development-only review. Light/dark sign-in screenshots were visually inspected.

An initial appearance test exposed that React Native Web did not emit aria-checked from accessibilityState alone. Explicit aria-checked was added; the full subsequent suite passed. Earlier automatic approval review hit a usage limit and executed no browser checks; after its reset time passed, the review/test command succeeded. No bypass was used.

Figma readback confirms centered avatar x=196.5 in all five 393 px voice frames, preserving 16 px spacing. The active voice screen remains editable (33 descendants, including eight instances) with no image fills. Dark palette has 16 existing semantic values plus a dedicated on-brand token; a contrast defect in the first dark reference was corrected and its final render inspected. No existing light-screen spacing was changed.

Android Studio installation and bundled Java were inspected. emulator -accel-check exits 0 and reports WHPX usable. ADB, android-37 platform and build-tools 37.0.0 are not yet installed; compilation/device execution remain NOT RUN. Browser call-control changes are local preview state and do not test WebRTC, tokens, camera/microphone permissions or media revocation. Native appearance persistence remains NOT RUN.

## AUTH-01a: provisioned authentication and account support

Executed 1 December 2026. TypeScript/lint pass. Unit boundaries: 4/4 pass (build-time private-key rejection, public client/HTTPS configuration, new-password length/confirmation/reuse policy). Expo Doctor passes 20/20 and static web export succeeds with the new route. Production npm audit reports zero vulnerabilities. Exact direct dependencies and lockfile root match.

The full UI suite passed 12/12 after the auth integration. Account support was rechecked after adding current-password entry: 1/1 pass. Final configured-provider browser run: 4/4 in 30.0 seconds with the actual Supabase SDK and intercepted synthetic HTTPS responses. It covers successful sign-in/password update/sign-out, navigation back without losing the account, rejected credentials, reload losing browser session, blocked unsigned password updates, editable metadata not granting UI privileges and local logout while the revocation endpoint is offline. Current password is sent with the authenticated update; new password fields clear. These are provider contract/UI checks, not successful production-account or database/RLS tests.

Live read-only Auth settings check: reachable=true, password provider=true, Google provider=false. No values, tokens or credentials were printed. Positive password sign-in/change against the user's real project awaits a privately provisioned synthetic account/manual check. Matching server password policy settings are not verified. Native SecureStore session restoration, student/driver/staff authorization, tenant RLS and T01–T27 remain NOT RUN.

The live localhost:8083 sign-in page returned HTTP 200. A separate clean browser context confirmed its configured Auth hostname matches the local environment, intercepting the synthetic login request before any real provider attempt. No actual email/password or token was used or printed. The preview is running in watch mode; this is not unattended monitoring or hosted deployment.

Two concurrent browser suites initially shared Playwright's artifact directory, causing a trace-file cleanup failure although the app assertions passed. Each suite now has its own output directory; both subsequent runs completed successfully. Automated suites disable local dotenv loading; the configured suite blocks all external HTTPS hosts except its intercepted synthetic provider, avoiding use of the user's live credentials. Docker CLI is installed but the engine is not running; no local database tests have executed.

## UI-04: icon controls, form surfaces and app branding

Executed 1 December 2026. TypeScript, Expo lint, unit boundaries 4/4, exact dependency/lock verification and production web export pass. Production npm audit: zero vulnerabilities. Final configured-auth run: 4/4 in 1.6 minutes, including password change, session loss on reload, spoofed-metadata restrictions and offline local sign-out.

Final main UI run: 14/15 passed in 2.7 minutes; only the newly added favicon assertion failed because it assumed an explicit link element. Expo's development middleware serves the configured image at the browser-default /favicon.ico path. The corrected test checks that endpoint's successful image response and square decoded dimensions, or an explicit icon link if present. The subsequent focused visual-control run passes 3/3 in 40.8 seconds. Together these establish passes for all 15 distinct UI scenarios; no single 15/15 run is claimed.

Coverage includes 48 px targets with centered glyphs, icon-only appearance entry with accessible name, deliberately revealed/re-masked passwords, automatically closing appearance choices, hidden scrollbar CSS with reachable overflowing content, readable separated fields, 320 × 420 keyboard-height simulation, no horizontal overflow at 320 × 640, local official Google artwork/font, theme persistence/system response, centered caller identity and functional entry/account-support behavior. Light/dark sign-in, 320 px sign-in, welcome and call-review screenshots were visually inspected. Full PNG app mark was inspected: upright complete SC lettering with inset spacing. Android launcher masks/native keyboard/system font scaling remain NOT RUN.

An initial icon accessible=false prop produced a browser warning overlay covering actions; removed from SVG icon props. Root icon imports also slowed Metro enough to time out the auth suite; changed to the package's supported per-icon subpaths, after which the same four auth tests passed within their unchanged 30-second budgets. An initial password-visibility assertion expected a literal type attribute; React Native Web removes it when revealed, so the test now checks the effective input.type property. None of these failed/interrupted runs is counted as passing.

Live preview restarted at http://localhost:8083 after app configuration changed. Its sign-in route returns HTTP 200 and the configured public auth hostname matches .env; synthetic login was intercepted before any real provider request. No secret, real identity data or private test password was used. User has prepared a synthetic account for direct manual testing. No real-project successful sign-in or installed Android build is claimed.

Database work remains unfinished and excluded from this UI commit. Docker engine 29.7.2 now runs, but the official Postgres image pull failed at Docker Hub with a TLS handshake timeout; no container, migration or RLS integration tests executed. Existing local SQL drafts need review and execution before any deployment.

## ENV-01b Windows Android toolchain

Verified Android Studio's Android 37 AVD boots with WHPX acceleration and appears as an authorized ADB device. The Windows setup check reported Platform-Tools 37.0.3 and Microsoft JDK 17.0.21.1+2. The JDK archive matched Microsoft's SHA-256 before extraction. Gradle 9.4.1 reported Studio JBR 25 in its version check and compiled the React Native and Expo build plugins with the local JDK 17. SDK Build-Tools 37.0.0 and NDK 27.1.12297006 completed installation. Native prebuild regenerated the ignored project and adaptive launcher resources. The Studio launch command opened the generated project. TypeScript, lint and diff whitespace checks passed.

Studio sync initially collided with the terminal build. The retry aligned the generated Gradle daemon criteria to Java 17 and configured one build at a time. The earlier terminal session disconnected before APK generation. The new build reuses cached dependencies and has a retained local console log. APK compilation, installation and native screen checks have their own acceptance record below when complete.

## DB-01 University profile policies

`npm.cmd run test:db` applied migration `20261201000100_university_profile_foundation.sql` in an in-memory PostgreSQL instance, with a fixture that simulates Supabase roles and broad default grants. Six scenarios passed. They cover active directory visibility, owner-only access, draft edit state, foreign user and university/campus mismatch denial, protection of approval fields and role/audit grants, verified roll-number uniqueness, and RLS enabled across all five tables. TypeScript, lint, lock consistency and npm install audit also passed. No hosted schema was changed. Supabase JWT, API, storage and real reviewer authorization still require integration validation.

## ENV-01c Android compile, install and launch

The first app build encountered Ninja's Windows path limit. Mapping the source drive failed because Gradle resolved native dependencies back to their physical paths. The final Windows runner mapped only an ignored C++ output cache and generated the Gradle configuration through an Expo config plugin. CMake shortened object paths, with the longest observed app object path at 218 characters. The generated Gradle hook runs before the Expo root plugin finalizes Android DSL settings.

`npm.cmd run android:windows -- -Mode Build` completed successfully in 9m 53s. The x86_64 debug APK was 98,546,415 bytes and passed `apksigner verify`. Android 37 booted, ADB installed the APK, and Metro returned HTTP 200 on port 8084. The native JS entry bundle loaded. ADB UI checks verified Get started, navigation to Welcome back, the Sign in action, and choosing both Dark and Light. The Android screenshot confirmed visible backgrounds, fields and centered icons. Expo's development overlay initially covered the appearance icon. The final launch used Expo's supported overlay flags, and the Windows runner sets EXPO_NO_DEV_MENU for future launches. Android Studio opened the generated project. TypeScript, lint, four auth boundary tests and six database policy tests passed.

After handoff to the sign-in screen, the user's synthetic account reached the authenticated Account support screen against configured Supabase. The account session was left open. No credentials were entered or captured by the agent. ADB showed no authorized physical phone at the last check. Native password change, session restoration, physical device operation and media tests remain open. No debug APK or screenshot was committed.

## UI-05 Entry and password screen readability

Body copy, labels and field errors use 15 px text. Sign-in's verification and help rows have the same icon width and text column. Account status and identity share the banner text column. Password headings, fields and responses share the form card's inset. Eleven targeted entry and support Chrome scenarios passed, including 320 px alignment and keyboard-height overflow. All four configured auth scenarios passed. A focused repeat of provisioned sign-in and password change passed the updated alignment assertions for account identity and the form heading. TypeScript, lint and diff whitespace checks passed.

## DB-02 Private student verification

`npm.cmd run test:db` passed all ten policy scenarios in the local PostgreSQL engine. New coverage checks denial of direct client submission, owner-only visibility, hidden identity and file paths, private bucket behavior even with permissive override policies, and transactional rejection of incomplete, oversized, mismatched or duplicate identities. Service retries preserve one request and one audit event. The fixture supplies dummy ciphertext and a digest to exercise database boundaries. Encryption, media decoding and hosted Storage API behavior were outside these SQL tests.

## VER-01a Server identity protection

Four local tests exercise consent and input validation, randomized AES-GCM encryption, matching HMAC for equivalent normalized CNIC inputs, different HMAC for different inputs, and authentication failures when decrypting under another account or key version. Invalid or reused keys are rejected. All 14 checks pass when run together with the ten SQL tests. The tests use synthetic identities and dummy keys. The helper is not yet connected to an HTTP endpoint or deployed.

## VER-01b Upload admission

`npm.cmd run test:db`: 17/17 passed, including three new admission scenarios. These exercise API-role denial, foreign-account denial, cross-worker admission via database locks, cooldown/hourly budget, failed/expired attempt rejection, idempotent finalize, and cleanup refusal after commit. PGlite tests are local; live concurrency, JWT and hosted Storage remain unverified.

## VER-01c Authenticated evidence endpoint

`npm.cmd run test:db`: 27/27 passed. Four image tests cover JPEG pixel decode/re-encode, PNG CRC and bounded scanline inflation, metadata removal, MIME spoofing, truncation, invalid filters, animation, extra bytes, dimensions and expansion limits. Six handler scenarios cover live-auth contract calls, account-forgery denial, ciphertext-only SQL parameters, required sides/consent, duplicate fields, quota denial, partial upload cleanup, ambiguous submit/abort protection, generic errors, origin/method policy and body limits. Storage/Auth responses are synthetic contract fixtures, not a hosted integration result.

The same ten image/HTTP scenarios passed in Deno 2.9.6 (initial run 344 ms). The isolated Edge entrypoint passed `deno check --config supabase/functions/submit-student-verification/deno.json .../index.ts`; `deno lint supabase/functions` passed. Initial checks identified an inferred never[] origin-list type and inline-import lint findings; both were fixed and rerun. A final focused Node handler run passed 6/6 after adding anonymous/unconfirmed-account denial, five-document success and measured stream-size assertions. App TypeScript/lint and four auth-boundary tests passed. npm install audit: zero vulnerabilities. Secret preparation was run twice: it printed no key material, the second run preserved the original file, and git check-ignore confirmed the file is excluded. Hosted CPU/memory and a full five-image submission still require measurement; no release readiness claim follows from local timings.

## APP-02a Student profile drafts

`npm.cmd run test:auth` main run: 7 passed, 1 failed in 3.5 minutes. The four existing auth scenarios passed after extracting the shared provider fixture. Three profile scenarios passed: read-only pending state; empty directory/missing schema; rejected draft validation and generic write denial. The fourth found that Save became enabled before choosing a campus after a university change. The handler already rejected a mismatched/missing campus; the button now also checks the selected campus/university pair. Its focused rerun passed in 27.9 seconds, covering create then update with exactly whitelisted fields and no profile/session persistence in browser storage.

A fifth profile scenario checks a 320×640 dark screen, readable field text, searchable selection, 48px targets and no horizontal overflow. Its first run used the wrong theme button role; the corrected radio selector passed (24.5 seconds; focused run 48.3 seconds). Nine distinct auth/profile scenarios therefore have passing results across these runs; no single 9/9 full-run claim is made. Screenshots of the light saved profile and narrow dark selection were reviewed. Final TypeScript/lint passed. Development directory SQL was applied twice in PGlite and retained exactly two fictional universities and campuses. No hosted profile persistence, native profile interaction or private onboarding is claimed tested.

## VER-01d Hosted checks and declarations — 2 December 2026

Five public checks passed against configured Supabase: populated university/campus APIs, anonymous profile denial, exact deployed method response and unauthenticated submission denial. Trusted-origin preflight also passed. Local backend 27/27, Edge type check/lint and Deno handler 6/6 passed after requiring address/accuracy confirmations in the encrypted payload. Existing CLI authentication deployed the function successfully; no API keys were retrieved. Hosted authenticated uploads, encrypted payload storage and cross-account RLS remain unverified by these public checks.

## APP-02b Private onboarding and updated Android build — 2 December 2026

The final full auth/profile/verification browser run passed 14/14 in 2.1 minutes. It exercises local photo processing with generated pixels, all five evidence uploads, conditional student-card back, address/accuracy/consent requirements, consent invalidation after edits, exactly one submission, uncertain-response refresh with no automatic retry, pending/rejected states, private preview/removal/discard and signed-out denial. Additional focused assertions passed for a read-only profile after returning from submission (15.4 seconds) and a fully visible replacement button on a 320px preview (14.3 seconds). Consent/pending/preview screenshots were visually inspected; review cards were corrected to the Figma proportions.

Earlier runs were interrupted or failed: concurrent native compilation left 243 MB free RAM and caused auth timeouts; those auth cases passed when rerun separately. A rejected-profile test restored an unchanged name and incorrectly expected Save instead of Continue; it now makes a genuine edit. An empty-string conditional created an Expo error overlay and was changed to a boolean condition. A duplicate profile route exposed by the discard test was fixed with dismissTo and profile refresh on focus. The final 14-case run passed after these fixes; no failures are hidden by forced taps or disabled checks.

Node backend 27/27, unit boundaries 6/6, app TypeScript/lint and Edge type check/lint pass. Unit cleanup cases reject gallery originals, directories, sibling caches, other hosts, traversal, query strings and other URI schemes. Hosted public checks passed 5/5. A CLI read-only query returned twelve true security flags for RLS, private bucket limits and restricted functions. Required secret names are present; no values/digests were printed or retrieved. Authenticated native uploads and owner/cross-user Storage behavior remain separate integration checks.

The x86_64 debug build succeeded in 21m 16s (466 tasks, 450 executed), its signature verified, and it installed over the existing emulator app with data preserved. APK: 99,068,383 bytes; SHA256 D39CA1B287CA769683680646400C346B7A6B9AF6EC2092CF24005C883C31A7AC. The first install attempt preceded Android's package-service readiness; an explicit boot wait and retry succeeded. Android 37 requested ACCESS_LOCAL_NETWORK for development connectivity. After allowing it on the test emulator, Metro loaded the updated bundle and the sign-in screen rendered. The merged manifest keeps allowBackup=false, camera permission and no broad media/storage or microphone permissions. The user has been asked to sign in locally; native photo selection/compression/upload/cleanup and camera denial are not yet claimed passed. A physical phone is not connected. Large-photo Edge CPU/memory, crash-orphan cleanup and reviewed-document retention remain acceptance work.

## DB-03 Scoped student review

`npm.cmd run test:db`: 37/37 passed after adding ten SQL scenarios. New coverage includes service-only execution; missing/false MFA rejection; foreign campus, coordinator, global admin, inactive/expired assignment and self-review denial; atomic approval/rejection, expiry and audit; idempotency and altered retry rejection; required boolean confirmations; each evidence kind and private identity independently required; inactive catalog/campus mismatch/suspended student denial; verified-roll uniqueness rollback; and private-decision RLS/grants. These fixtures simulate a trusted backend's MFA result and do not validate a real JWT/TOTP session.

The development migration applied successfully through authenticated CLI db query. Five read-only hosted flags passed: private review RLS, private schema denial, anonymous/authenticated RPC denial and trusted-server RPC access. No roles or decisions were provisioned. Real staff JWT AAL2, secure identity/document viewing and reviewer UI remain untested/unimplemented until the staff endpoint milestone. The retention timestamp is tested; actual Storage deletion is not implemented.

## SEC-01 Public repository credential audit — 4 December 2026

Confirmed public GitHub visibility and fetched refs. Official Gitleaks 8.30.1 Windows archive SHA-256 matched D29144DEFF3A68AA93CED33DDDF84B7FDC26070ADD4AA0F4513094C8332AFC4E. Full reachable history scan: 20 commits, approximately 1.02 MB of changes. Initial four generic-rule matches were individually verified as a Git commit hash, appearance preference storage name, prose about server-secret types and the approved Figma file ID. Exact historical fingerprints were recorded, and the reviewed scan exited 0 with no remaining leaks. Independently compared five local configuration values against 315 unique reachable blobs: no private-key match; only the documented localhost origin matched. No historical environment/private-key/service-account/private-data/APK paths were found; ignored-file checks passed. Reports contain fully redacted findings and remain ignored. This is a credential audit, not an application release/security certification.

Native integration status correction: the user signed in directly on the emulator. Profile continuation, synthetic private form entry, four gallery document selections, uncropped private preview, camera denial with the selected photo preserved, address proof and consent were exercised. Submission returned an uncertain result. Explicit refresh did not show pending, and a read-only last-15-minute aggregate found zero admissions/requests/evidence objects. Ten owned image-cache files remained after the failed submission, as intended for an unresolved draft; successful cleanup remains unverified. The gallery fixture was preserved. No duplicate retry or real document was used.

## VER-01e Diagnostic privacy and preview recovery — 4 December 2026

Backend suite passed 38/38; focused handler suite passed 7/7. New assertions verify that identity-configuration, Storage and submission failures report exactly a fixed stage and status, expose no account/request/identity values, preserve ambiguous-commit evidence and still clean up safely when the reporter itself throws. Auth failures are not reported as unexpected faults. App TypeScript/lint and Deno 2.9.6 Edge type check/lint passed. The updated function deployed successfully without API key retrieval. Native development output records numeric HTTP statuses or a fixed transport-incomplete message only.

Emulator startup initially hit a System UI ANR, not an observed app crash. A cold boot without snapshot loading/saving restored the visible welcome screen; the existing APK's checksum was verified before installation and no data wipe was performed. The sign-in form was opened for the user. A fresh authenticated submission remains pending; these diagnostic tests do not establish hosted upload success.

## VER-02a Staff decision HTTP boundary — 4 December 2026

Combined backend suite passed 45/45. Seven new handler scenarios passed under both Node and Deno 2.9.6 (Deno: 214 ms). They cover missing/invalid/anonymous/unconfirmed accounts; claim signature/subject/issuer/audience/role/time/session checks; AAL1 and absent/unverified/non-TOTP factors; server-derived reviewer/MFA; forged authority and extra JSON fields; strict confirmations, dates and reason codes; generic SQL denial/conflict/failure responses; CORS/method/MIME and declared/measured body bounds. A test uses the actual Supabase SDK with generated ephemeral ES256 keys and an intercepted JWKS/Auth/database server: a valid token reaches the decision once, while an edited assurance claim, AAL1 token and foreign issuer do not. No real provider request or private credential is involved in that test.

Edge type check/lint passed with the new isolated dependency lock. Existing CLI login deployed the function. The seven public hosted checks passed, including the exact new GET 405 response and missing-auth POST 401; these prove deployment/denial, not a successful staff decision. Earlier SQL tests cover scoped roles, self-review denial and atomic/idempotent decisions. Real TOTP enrollment/challenge, staff authorization and private evidence viewing remain untested until the staff UI and a separately authorized synthetic reviewer are ready.

## APP-02c Native upload integration — 4 December 2026

Reproduced the pre-admission failure with the actual installed Expo multipart serializer: URI-only photo parts throw Unsupported FormDataPart implementation. Added a regression check executing the installed Expo FormData patch/serializer, then round-tripping all five byte-backed evidence parts through a standard multipart parser to verify names, MIME and content. Unit suite passes 8/8. Native files now use Expo File; web uses its existing processed Blob. Unavailable or changed cached files fail before a request is sent.

The initial retest was invalidated by private-wizard hot reload retaining stale state after effect cleanup. No extra request/admission was recorded; the app was force-stopped/relaunched with its session preserved, and the synthetic draft was rebuilt using generated pixels. That fresh-process test returned 201, displayed pending, persisted one admitted/submitted attempt and one request with five private Storage objects, and retained pending after explicit refresh. Returning to the profile showed View verification status and the submitted fields were locked. The original synthetic gallery image remained available. No real identity document was used.

Cache verification found ten remaining files, all approximately 25 minutes old and none younger than five minutes; they predated the successful test. Newly selected picker/manipulator files had been removed. This establishes normal successful cleanup, not crash/force-stop orphan cleanup. Startup orphan handling remains the next task. After the change, the full browser auth/profile/verification regression passed 14/14 in 2.3 minutes; TypeScript/lint and unit 8/8 passed. The emulator was temporarily closed with userdata preserved for these memory-intensive checks.

## PRIV-01 Local orphan cleanup — 4 December 2026

Unit suite passed 11/11. Three new scenarios cover deletion only within the two SDK photo directories, once-per-process behavior, outside/sibling/traversal paths, unexpected directories, retry after deletion failure and absent directories. No recursive or external deletion occurs. TypeScript/lint passed; an initial lint finding about synchronous setState in an effect was fixed by moving the retry loading transition into the button event. Three focused browser cases passed in 42.7 seconds through the new startup gate: provisioned sign-in/password/sign-out, full five-photo submission and signed-out denial.

Cold-start integration used the ten known synthetic files left by earlier force-stops. The first inspection occurred while the app was still loading; after the welcome screen rendered, the app's cache count was zero and the original gallery fixture remained. No ADB deletion of these private cache files was used. No app data wipe or new native dependency was needed. Hosted orphan cleanup and 30-day raw-evidence deletion remain separate tasks.

## STAFF-01 Staff authenticator UI — 4 December 2026

Final auth/profile/verification/staff suite passed 20/20 in 2.6 minutes. Six staff scenarios cover forged metadata without assignments; role revocation before opening/verification; TOTP enrollment/challenge with no setup/token persistence in browser storage; invalid codes; restart of only an incomplete SathChalo factor; clearing setup material on recovery navigation; and readable narrow dark layouts with 48px actions and no horizontal overflow. Setup checks also require the primary action and app heading to remain inside the viewport. Light challenge/enrollment and 320px dark screenshots were reviewed with animations disabled and the appearance sheet closed. The two original recovery SVGs retain their geometry and native 24px dimensions with semantic stroke colors.

TypeScript/lint passed. Initial failures exposed malformed synthetic JWT signature encoding in the old shared fixture and a duplicate support route; the fixture was corrected without relaxing server validation, and recovery now dismisses to the existing route. Route-transition selectors were scoped to the newly opened screen so tests do not wait on retained controls from the previous route. One overlapping browser invocation invalidated that run's artifacts; it was not counted as a pass, and the final suite ran serially. SDK MFA responses, factors and QR are synthetic intercepted fixtures; real staff TOTP, native enrollment/QR and live review authorization remain unverified pending the separately provisioned reviewer account. No staff role or live factor was created during these tests.

## DB-04 Audited staff-access data boundary — 4 December 2026

`node --test --test-concurrency=1 supabase/tests/*.test.mjs`: 51/51 passed in 13 seconds. Six new SQL scenarios verify API-role/private-helper denial, campus-only pending queues without identity/path fields, authorized server material and successful-view audits, denied foreign/self/MFA/role/arbitrary-file access with persistent safe audits, revoked roles/inactive catalog/suspended or mismatched profiles, actual same-campus staff self-review denial, missing private identity and completed-request denial. Local fixtures use synthetic ciphertext and paths; they do not prove hosted decryption or Storage reads.

The development migration applied through existing CLI authentication. Four read-only metadata flags passed for function existence, API denial, trusted access and private-helper denial. No role was provisioned. A separate live reviewer preflight showed one eligible supplied account but it matched the pending student, so assignment was stopped before mutation. The owner was asked for a different UID; same-campus authorization remains confirmed.


## STAFF-02 and VER-02b - 4 December 2026

Hosted reviewer preflight confirmed the corrected UID is eligible, separate from the pending student, has no existing assignments and matches an active catalog scope. A guarded transaction assigned only the authorized campus university-admin role for 14 days. Postflight confirmed active/unexpired/temporary scope, a distinct student and the bootstrap audit entry. No student approval, live MFA enrollment or private evidence access was performed.

Full backend suite passed 60/60 serially in 10 seconds. Seven viewer scenarios cover online/signed TOTP authorization before private access; server-derived authority; queue output whitelisting; real AES identity roundtrip and corruption denial; canonical audited Storage downloads without public URLs; scope/RPC/path/missing/size/expired-preview failures; forged fields, unknown kinds, measured/declared body limits; MIME/origin/method/CORS rules. Two additional identity tests reject changed owner/version/key/ciphertext and malformed configuration. Existing decision tests still pass, including real SDK signature verification and edited-assurance rejection. Twenty focused viewer/identity/decision tests also passed under Deno 2.9.6; Edge type checking and four-file lint passed.

Deployed staff-verification through the authenticated CLI without retrieving secrets. All nine public hosted checks passed, including exact viewer GET 405 and unauthenticated POST 401. These tests establish endpoint deployment/denial, not live AAL2 private access. Queue/viewer/decision client UI, native real-provider TOTP and a real staff decision remain untested/unfinished. No frontend source changed in this slice; prior 20/20 browser evidence remains the latest UI regression.


## STAFF-03 Student queue, private review and decisions - 4 December 2026

Full synthetic auth/profile/verification/staff browser regression passed 30/30 in 2.6 minutes. Ten new review scenarios cover denied/signed-out and empty queue states; memory-only document/identity inspection and no browser persistence; background/pagehide clearing; display expiry; clearing open identity after campus revocation; all six approval checks, impossible-date denial, Pakistan validity and explicit confirmation; allowlisted rejection guidance; network-uncertain/conflicting decisions without automatic retries; readable narrow dark layout and no page overflow. Existing 20 cases also pass. A final two-case run passed for preview encoding and rapid approval taps after native compatibility review; a rapid second tap cannot abort or duplicate an in-progress decision.

Unit suite passed 18/18, with the seven affected cases rerun successfully after final strict-TypeScript adjustments. Tests compare the Hermes-safe encoder against standard Base64 for all byte values, padding boundaries and 500,000 bytes; reject oversize/empty/non-image data; enforce account binding, current bearer/no forged reviewer fields, display leases, bounded document MIME/size and uncertain decision behavior. TypeScript and Expo lint passed. The affected viewer/decision backend suite passed 14/14, Edge type check/lint passed, and nine hosted public checks passed after viewer deployment. No SQL changed; prior full backend 60/60 remains the latest full SQL/security run.

Reviewed synthetic application, decision and explicit-confirmation light screenshots and the 320px dark application screenshot. Refined the applicant summary and moved decision headings/confirmation ahead of secondary content to match the Figma hierarchy. No real account/QR/document screenshot was captured. Android production export passed in 16.4 seconds: 1,449 modules and 3.6 MB Hermes bundle. No native dependency changed, so the installed development APK loads the new JS through Metro. Reopened the emulator after browser checks; real-provider staff TOTP/authorized private reads and a live decision remain unverified until the user completes enrollment privately. This milestone does not prove a release APK, driver eligibility, rides, chat/calls or retention.


## DB-05 Driver/vehicle foundation - 4 December 2026

Full backend suite passed 72/72 serially in 8.3 seconds. Twelve driver cases cover owner-only reads, anonymous denial and no direct mutation even with the service role; server-derived owner/campus and fixed audit reasons; unverified/expired/suspended students and inactive catalog; invalid fields/capacity/foreign vehicle/missing driver denial; pending/suspended/revoked edit locks; separate licence/vehicle approval with permitted category; Pakistan-date licence expiry and immediate revocation; changed tenant snapshots; material licence and vehicle edits invalidating only affected approval, unchanged no-ops and another unchanged vehicle staying eligible; self-approval/capacity constraints even on trusted metadata; bounded three-vehicle pilot creation and private-helper denial for API roles.

The initial fixture reused one uncast SQL parameter as both UUID and text, producing an inconsistent-types error before scenarios ran. Explicit UUID casting corrected the fixture; no production authorization was loosened. The migration then applied through authenticated development CLI. Six metadata flags passed: RLS, anonymous read denial, direct-write denial, authenticated-only draft RPCs, private helper denial and owner policy presence. No hosted driver/vehicle rows or approvals were created, and this does not prove private driver evidence, review or ride publication.


## VER-03a Private driver details crypto - 4 December 2026

Five new scenarios pass under Node and Deno 2.9.6: private-field normalization/declaration enforcement without approval claims; malformed date/control/length/type denial; random-nonce encrypted roundtrip; rejection after changing account, vehicle, application, key version, encryption key or ciphertext; invalid binding/key/ciphertext bounds. Deno lint passes. Fixtures are synthetic and the helper has no client import or deployed handler yet. No browser/native flow or live driver upload is claimed by these crypto tests.


## DB-06 Private driver submission - 4 December 2026

Full backend suite passed 85/85 serially. Eight new scenarios cover service-only server-owned admission/snapshots; complete four-document atomic submission preserving student approval; one-audit idempotency with altered-ciphertext denial and no cleanup after commit; each missing side, MIME, oversized/malformed size and nested path rollback; driver/vehicle metadata edits and revocation between admission/finalization; expired/failed/unbound attempts and another account's abort denial; one-minute/five-hourly failure-resistant limits; owner-only request reads with ciphertext, document metadata and Storage inaccessible even under permissive fixtures. A local PL/pgSQL CASE-expression parser error was corrected with explicit parentheses before any hosted deployment.

Migration 7 applied through authenticated CLI, followed by six passing read-only flags: request RLS, direct-write denial, private-data denial, service-only upload RPCs, private bucket limits and no readable private identifiers. No hosted driver application/images were created or decrypted. HTTP upload, driver reviewer flow and Android driver UI remain unfinished; these SQL tests are not a live upload result.


## VER-03b Driver upload endpoint - 4 December 2026

Full backend 92/92 passes. Seven new HTTP scenarios cover confirmed online Auth and forged root fields; canonical four-image private upload with actual crypto roundtrip and no plaintext SQL/original filenames; unique fields, all evidence, consent/authorization and bounded private JSON; budget/stale metadata denial before uploads and corrupt-image abort; safe cleanup after partial Storage failure; retention on uncertain commit/abort with generic errors and fixed diagnostics even when the reporter throws; origin/method/MIME and measured/declared total body limits. Optional registered-owner data is not required for the approved licence/plate flow.

The existing seven student-handler scenarios also pass after sharing the same bounded-form implementation. Nineteen driver HTTP/student HTTP/private-detail cases passed under Deno 2.9.6; both Edge entrypoints type-check and five changed server files lint cleanly. Deployed both upload functions through existing CLI authentication, retrieving no secret. Eleven public hosted checks pass, including exact driver GET 405 and unauthenticated POST 401. No hosted driver evidence was submitted, decrypted or approved. These are deployment/denial and isolated handler proofs, not a live Android driver flow; UI and staff driver review remain next.


## DB-07 Scoped driver decisions - 4 December 2026

Full backend suite passed 100/100 serially. Eight new driver-review scenarios cover service-only trusted MFA; wrong campus/coordinator/global/expired/inactive staff and self-review denial; atomic driver/vehicle permission and lowered capacity with preserved student approval and a 30-day evidence deadline; actionable rejection; exact idempotency with altered payload/operation and revoked-authority denial; each manual check and permitted category/capacity bounds; each required document, actual stored object and sealed details; expired/changed/inactive/suspended state; private decision-row denial even to direct service-role queries. Constraints/transactions are tested locally; no concurrent real-server driver-review race was measured.

Migration 8 applied to development and all five metadata flags passed: function exists, client EXECUTE denied, service EXECUTE allowed, decision RLS enabled and private decision table access denied. No hosted driver row/approval changed. Signed-MFA driver HTTP API/private viewer and native driver flows remain unimplemented; database tests alone do not establish live staff review or release readiness.


## INT-01 Real staff provider/native integration - 4 December 2026

Found and fixed three integration defects despite earlier separate unit/browser/server passes: decision status/date/checks serialization; the provider's canonical signed TOTP method; and native/server clock skew rejecting a valid preview lease. Added a real repository-to-real-Edge-handler unit boundary for both decisions and Pakistan end-of-day conversion. Provider-shaped fixtures now use totp objects; malformed/invented methods, OTP, password-only and AAL1 remain denied. Added skew tests in both directions, including five-minute clock offsets, while capping local display at thirty seconds from request start and rejecting longer/stale leases. No security check was bypassed to make the live test pass.

Unit 20/20, full backend 101/101, affected Edge Node/Deno 15/15, TypeScript/lint and eleven hosted public checks pass. The full browser suite passed 30/30 in 3.7 minutes after the decision/TOTP changes. After the final clock helper, the scoped run had nine passing cases and one failure because the new mock document response overrode Date exposure with an old header. Corrected that fixture to match the deployed endpoint; the focused clock-skew/private-document/background-clearing case passed 1/1 in 17.9 seconds. Those results are recorded separately, not claimed as a fresh full thirty-case run.

Real Android reviewer setup was performed privately by the owner. After deploying the corrected verifier, safe fixed-label checks confirmed queue/application/document rendering and Enlarge preview; later Private view cleared/Refresh queue confirmed expiry. No screenshots of private content or authenticator material were taken. Aggregate audit counters confirmed authorized reads; zero student decisions were made. One automation selection stopped safely before an offscreen control, and a temporary UI-dump failure did not count as a pass; subsequent checks succeeded. Live approval/rejection and physical-phone testing remain open. Temporary development telemetry printed only booleans/numeric clocks and was removed before commit.

INT-01 Android production export also passed: 1,450 modules in 8.1 seconds, 3.6 MB Hermes bytecode under ignored .cache/export-android-review-integration. No native dependency or new signed APK was introduced.


## DB-08 Audited driver access - 4 December 2026

Full backend 107/107 passes. Six new cases cover service-only access and private-helper denial for all API roles; matching-campus pending queue with no identity/path fields and exclusion of self/foreign requests; authorized server-only sealed material/canonical document metadata with access audit; persisted non-leaking denials for role/campus/MFA/self/path errors; revocation, changed snapshots, suspended student, missing ciphertext and completed review; expired pending licence inspection/rejection while approval remains blocked. The test file also re-runs the existing eight driver-decision cases against all nine migrations.

Migration 9 applied to development and four metadata flags passed for function existence, client denial, trusted service access and private-helper denial. No real driver row/evidence was read. Signed-MFA HTTP proxy and driver UI remain separate work; these database tests do not prove their integration.


## VER-04 Driver staff HTTP - 4 December 2026

Full backend suite 115/115 and unit suite 20/20 pass. Eight new driver-handler scenarios cover online/signed current TOTP AAL2 before SQL; actor derivation, whitelisted queue and bounded no-store leases; actual bound decryption and rejection of corrupted ciphertext/snapshot mismatch; canonical private binary download with exposed Date/expiry; scope/path/missing/changed/expired-byte failures; canonical approval/rejection, exact operation result and generic SQL/uncertain errors; forged authority/check/category/capacity/reason fields; unsafe origin/method/MIME and measured/declared JSON caps. Shared student-handler JSON parsing and real SDK signature tests still pass.

Sixteen driver/student decision-handler cases passed under Deno 2.9.6. Edge entrypoint typecheck and three-file lint passed. Deployed driver-staff-verification through existing CLI authentication; all thirteen public configuration/denial checks passed. No frontend source changed in this slice, so prior browser/native INT-01 evidence remains latest. No real driver was submitted/approved or privately inspected; driver mobile UI/live integration remains open.

## UI-05 Home after sign-in - 4 December; handoff 5 December 2026

Final complete auth/portal/onboarding/staff suite passed 41/41 in 5.5 minutes; entry/visual suite passed 15/15 in 1.3 minutes. Eleven added portal cases cover new/draft/pending/rejected/suspended/deactivated accounts entering Home; voluntary Requests navigation with no profile/role writes; current approval without application prompts; revocation refreshed on return; expired validity; safe load errors/retry; guidance expansion; 320 x 640 dark layout with reachable 48+ px tabs and no horizontal overflow; signed-out deep-link denial. Existing submission test now returns Home after successful submission, reopens the request and confirms exactly one upload. Existing private photo cleanup, uncertain-response, campus/MFA/review and current-password checks remain in the full regression.

Initial run passed 38/41: an account-email locator matched a hidden underlying screen, a pending-status test still expected the old profile destination, and adding a new module during that running development-server session produced a stale Metro resolution error. Scoped the email to the support screen, updated the navigation expectation and restarted before the final full passing run. A direct Date.now render call was caught by lint and replaced with an effect-managed approval clock. Final TypeScript/lint pass; unit suite passed 20/20. Backend/server code is unchanged; 115 backend and sixteen Deno cases are previous VER-04 evidence, not newly rerun here.

Eight editable Figma amendment frames plus reusable cards/navigation were created with existing semantic variables/components and inspected as rendered light/dark Home, Requests and Account. Sign-in/tab/request prototype links were updated. Component instance text was raised to at least 15 px, with dark vector contrast corrected. Invalid prototype and unsupported parent-property attempts were corrected through state inspection; final tool calls and screenshots confirmed the actual result. Frame IDs are in UI_BASELINE.md.

Live Android emulator navigation passed Requests, Account and Home using only allowlisted labels; all tabs measured 318 x 168 physical pixels at density 420, approximately 121 x 64 dp. The current account's approved status appeared on Home without an application prompt. A Home-only screenshot confirmed layout without private evidence, account email or authenticator material. No approval, role, profile or backend write was performed. Android production JS export passed with 1,460 modules in 21.6 seconds and a 3.7 MB Hermes bundle. Existing development APK retained; this is not a new release APK or physical-phone test. Web /home returned HTTP 200, Studio is running, and native Metro 8084/web 8083 were restarted for new route discovery.

## DRIVER-01 Mobile application - 5 December 2026

Unit suite passed 25/25. Five new cases cover exact Pakistan end-of-day/leap-date validation and capacity bounds; account mismatch, consent and evidence rejection before writes; strict private-data-free draft RPCs and four-part canonical payload; metadata/network/server/conflict/malformed uncertainty without retries or private diagnostics; actual client-to-actual Edge handler admission/encryption/upload with successful bound decryption and four canonical private objects.

Final driver browser suite passed 8/8 in 1.7 minutes. Covers non-approved users reading requirements without writes; four processed images and exactly one consented submission; invalid dates/missing evidence; lost response requiring refresh; metadata permission denial without upload; pending/rejected/approved status and empty resubmission fields; 320 x 640 dark preview/removal/background cleanup; unavailable reads and false server eligibility without invented approval. The related 24-case run passed all eleven portal and five student-photo cases plus seven driver cases; the remaining preview assertion incorrectly inspected the hidden accessibility img rather than its visible fitted sibling. Corrected the assertion against React Native Web's actual rendering; the subsequent full eight-driver run passed. An earlier lost-response assertion expected newly saved metadata before refreshing; clarified the uncertain UI to offer refresh without another application action. Final screenshots confirm the concise two-card consent screen; the narrow dark capture includes the theme transition sheet and is not claimed as a final unobstructed full-form image.

TypeScript/lint and diff whitespace checks passed. Android production JS export passed: 1,463 modules in 11.2 seconds, 3.7 MB Hermes bundle under ignored .cache/export-android-driver-application. No native dependency or new APK. Figma Requests entries now link into approved D01 and show application availability; D02/D04/D05/D06/D07 text/layout was inspected before implementation.

Live installed Android app loaded own driver state, accepted masked synthetic licence/plate and readable date/vehicle inputs, processed all four selections from the only confirmed synthetic gallery fixture and preserved the draft across system-picker returns. Android 37's picker required Done after selection. A native development performance overlay initially obscured automated inspection; its menu toggle was used and normal app inspection resumed. Consent and submission completed through the real configured backend: native pending labels are visible and a read-only aggregate query confirms one matching synthetic pending request, four document rows and four matching private Storage objects. No real identity data, private paths, credentials or authenticator material were printed/captured. No student/driver approval or staff role was changed. Manual staff driver-review integration remains next.

## STAFF-03 Driver review client - 5 December 2026

Unit suite passed 31/31. Six new driver-review client scenarios cover bearer/account binding and DTO whitelisting; malformed date/request/capacity/kinds/leases; memory-only bounded image reads; required checks/classes/capacity/reasons before network work; uncertain/denied/conflicting outcomes without retries or private errors; actual client-to-actual Edge handler bound decryption and canonical approval/rejection with provider/RPC fixtures. Approval sends verified plus six checks and reviewed passenger capacity; rejection sends empty checks without approval fields. Existing real student decision contract still passes after extracting shared HTTP/image helpers.

The 26-case browser run passed in 6.1 minutes: ten new driver review cases, six staff/MFA and ten existing student-review cases. Driver cases cover signed-out/denied/empty states, deliberate reveal, private binary display/background cleanup, six-check/class/capacity and explicit approval confirmation, actionable rejection, unknown/conflicting decisions, expired/incomplete evidence, display expiry and narrow dark layout. An added driver revocation case passed its focused 1/1 run in 18.5 seconds. Approval screenshots show reviewed total occupants and permitted types; existing student review and authenticator behavior remained intact. Staff Back was then aligned to Home and that queue-navigation case extended to verify it; the original 30-second test budget expired after reaching its final expected signed-out view, so only this expanded case was given sixty seconds for its rerun. This is test orchestration, not a measured app latency or a relaxed authorization assertion.

TypeScript/lint and diff checks pass. Android JS export passed: 1,465 modules in 32.4 seconds, 3.7 MB Hermes bundle under ignored .cache/export-android-driver-review. No native dependency, new APK, migration or endpoint deployment. Approved U08/U08C were inspected against the shared native forms.

The owner entered the separate reviewer and existing authenticator privately. Real emulator checks confirmed one authorized driver queue item, a loaded application with masked licence/plate, private licence image rendering and subsequent expiry clearing (document and private inspect controls absent). Read-only aggregate audit counts were two queue reads, two application reads and one document read; the matching synthetic request remained pending, with zero approved. Initial automation guards stopped safely on duplicate native button/text matches, a workspace still loading, and Windows PowerShell middle-dot source encoding; after fixing only the ignored helper, actual native document rendering and clearing passed. No screenshot, document bytes, raw identity fields, passwords or MFA material were collected. No live approval or rejection was attempted; those live decisions remain an explicit integration gap rather than being inferred from contract tests.

The final expanded queue/denial/back-to-Home/signed-out case passed 1/1 in 24.5 seconds (31.4 seconds including test startup). This covers the last navigation change; it does not represent a newly rerun full 27-case suite. A subsequent optional native Back helper found the hierarchy temporarily unavailable and stopped without a tap; this does not negate the earlier successful private-view expiry check.

## FIX-06 Review resume - 5 December 2026

Student/driver browser regression: 25/25 passed in 5.7 minutes, covering expiry-in-place, retained date/checks/class/capacity, evidence-change reset, revoked access and a fresh operation ID for an explicit mocked decision. Two added focused cases passed (final Playwright last-run artifact status passed, no failed tests): private image cleared/re-fetched in place and repeated background events after an uncertain decision leave queue reconciliation usable. Unit suite 31/31; affected backend Node and pinned Deno suites 18/18, including three new canonical/key/domain/version revision tests. Both Edge entrypoint checks pass. Final TypeScript/lint and thirteen hosted public denial/reachability checks pass. Android Hermes export passes: 1,465 modules, 3.7 MB bundle, ignored .cache/export-android-review-resume; existing APK retained.

The first lint attempt caught a render-time ref read; replaced it with explicit canResume state. Review also caught repeat-background events disabling uncertain-outcome refresh; fixed and regression-tested. Both development viewers deployed successfully with their existing custom signed-MFA authorization. Browser decisions are synthetic mocks; no hosted approval/rejection was submitted. Native live resume validation is recorded separately below.

Native follow-up: the existing reviewer session opened the authorized driver queue, which returned the explicit caught-up/empty state on refresh. The smoke test therefore stopped before opening any application; a live expiry/resume cycle could not be exercised. No replacement application or approval was fabricated. Browser resume coverage and Android export pass; live native resume remains unverified until a pending application exists. Prior pending counts are historical snapshots, not current state.

## DB-09 Ride publication/discovery - 5 December 2026

Full local backend regression passes 130/130 in 17.5 seconds with serial file execution. Twelve new SQL scenarios cover owner/scope derivation, ordered normalized landmarks, one receipt/audit, exact retry across session time zones, changed payload conflicts, independent student/driver/vehicle/class approval, immediate revocation and tenant changes, invalid capacities/money/time/coordinates/unknown fields, covered departure validity, campus privacy DTOs, bounded stable literal search, current driver/vehicle validity filtering, inactive/expired viewer denial, direct API/service access denial and seat/point constraints. An initial test-hook failure was a wrong migration filename; corrected before the successful targeted/full runs and remote application.

Development preflight confirmed the required eligibility helper and absent new tables. Additive migration applied successfully. All six read-only metadata flags in supabase/checks/ride-publication.sql pass; npm run check:rides confirms four anonymous boundaries return 401. TypeScript/lint and diff whitespace checks pass. No hosted ride was published, no account approved, and no UI or native dependency changed in DB-09. Existing native review/export evidence remains in FIX-06. PGlite is a single-connection harness; this task does not implement seat booking or prove parallel acceptance. Those require the next transaction slice and an independent-connection race test.

## DB-10 Atomic booking and real concurrency - 5 December 2026

Full local backend suite passes 146/146 in 34.0 seconds, serial file execution, including sixteen new booking scenarios. Coverage includes unreserved pending requests, agreed fare/pickup derivation, exact retry/conflict/duplicate prevention, current campus/student/driver/vehicle/expiry/class/capacity checks, full-ride failure, owner authorization, once-only cancellation, rebooking with a new operation, current-status replay after cancellation, pre-departure/closed-state guards, revocation-safe withdrawal, owner-only notification columns/RLS, API/service/private-helper denial and relational/seat constraints. A deliberately failing outbox insert proves the seat, booking status, receipt, audit and new notification all roll back.

The initial fourteen-case run passed; two meaningful capacity/outbox-failure cases were added and all sixteen passed in the full run. TypeScript/lint and diff checks pass. No UI/native dependency changed, so previous mobile/browser checks remain historical evidence rather than being rerun or claimed as booking UI tests.

Real PostgreSQL command npm.cmd run test:db:race passes 7/7. Each race uses distinct backend PIDs and verifies that the second connection is blocked by the first through pg_stat_activity/pg_blocking_pids before outcomes are asserted. Tests: competing final-seat acceptance (one confirmed, other pending with Ride full); identical accept retry (one decrement/audit); concurrent cancellations (one release/event); duplicate active passenger request; operation-ID conflict across rides (losing seat/booking/events rolled back); committed suspension while acceptance waits (denied); acceptance then waiting cancellation (no lost seat). Notification/outbox counts match exactly.

Runner creates only a new digest-pinned official PostgreSQL 17.12 local container with network none, no published ports/host mounts, read-only root and bounded tmpfs data. Test-only local trust never affects Supabase; no real secrets are used. The runner removed its own container/data, and a label-filtered Docker check found no remaining test container. It leaves unrelated containers/images untouched. The pinned image remains cached for reruns. These are real PostgreSQL concurrency tests, not a PGlite parallelism claim or hosted performance measurement.

After the development additive migration applied, all eight flags in supabase/checks/atomic-bookings.sql and all ten public check:rides boundaries passed (401). No hosted booking mutation or approval was performed. Trip transitions/cancellation, scoped reconciliation/list UI, notification dispatch and physical/mobile booking integration remain untested/unimplemented follow-up work.

## DB-11 Lifecycle and read contracts - 5 December 2026

Backend 155/155 passes in 38.2 seconds, with nine lifecycle/read scenarios plus the updated atomic tests. Covers cancel-all/once-only events, pending expiration, completion/utilization/timestamps, state/actor/operation conflicts, confirmed-student/driver/vehicle rechecks, withdrawal after expiry, outbox-failure rollback, visitor/driver/passenger DTO separation, cross-campus denial, historical booking list filters, kind/owner-specific operation resolution and private/API denial. Corrected the old test's direct in-progress fixture to include a start time under the new timestamp constraint. TypeScript/lint and diff checks pass.

Real PostgreSQL races expanded from seven to twelve; all pass with separate backend PIDs and observed blocking. New cases cover acceptance then cancel-all, cancel-all preventing waiting acceptance, start expiring pending before waiting acceptance, identical completion retry and concurrent cancel-all. Notification/outbox counts and seat/status invariants pass. Test-owned network-isolated container/tmpfs data were removed; no hosted data or secrets used. No native/UI lifecycle test is claimed yet.

DB-11 deployment: additive migration applied successfully to development; all seven lifecycle metadata flags and sixteen anonymous REST denial checks pass. Twelve development migrations are applied, with CLI migration history still unreconciled. No hosted trip mutation/test approval was performed.

## RIDE-01 Mobile core flows - 5 December 2026

Unit suite passes 37/37. Six new cases cover Pakistan calendar/timezone/midnight validation, the real mobile RPC client against the actual SQL schema for publish/search/request/accept/cancel/start/complete/history/operation resolution, real SQL denial masked at the client, mismatched-account prevention, uncertain malformed/server-success responses and invalid capacity/money/landmark input. No fake success is used for this contract test.

Final ride browser suite passes 10/10 in 2.7 minutes: passenger pickup/request/cancel including rapid double tap, driver acceptance/start/completion, unknown-response reconciliation without a second write, consented four-stage publisher, unavailable driver/revoked access, 320 x 640 dark layout/touch targets, signed-out deep links, decline/cancel-all/history, empty/full discovery and background/revocation clearing. Eleven portal cases passed in the related 18-case run. After the approved pickup-step visual correction, all three affected passenger/recovery/narrow-dark cases pass in 40.7 seconds. Final Back-navigation checks and final render evidence are recorded below.

Initial runs exposed genuine defects: empty-string conditional children created a development error toast over footer buttons; driver detail incorrectly selected a passenger booking as its own; after cancellation, the latest closed booking was omitted. Fixed all three. Route typing required app/rides.tsx rather than a stale new-folder index, and render-time clock calls were moved into lazy initialization/useApprovalClock. Extended multistep test timeout to sixty seconds, matching existing long workflows; no forced clicks or hidden errors. A remaining eligibility conditional was corrected after the combined run (16/18, with all eleven portal cases passing). The final ten-case run passes.

Native read-only navigation passed against the real development account: public date/destination form, loaded upcoming/history and driver eligibility. The owner then confirmed an approved synthetic driver signed in privately. Native app publication and cancellation passed: tomorrow, one passenger seat, zero PKR, clearly synthetic public labels. Read-only aggregate verification: synthetic_rides=1, synthetic_cancelled=1, synthetic_open=0, publication_audits=1, cancellation_audits=1. No raw identity/auth material, private document, approval or existing ride was touched. No automatic retry was made. Live two-account native booking/acceptance/completion and physical-phone tests remain open.

Android JS export passed with 1,473 modules and a 3.8 MB Hermes bundle using existing dependencies/APK. Final source export is recorded below; this is not a new signed release APK or proof of phone media. Previous full backend 155/155 and twelve real PostgreSQL races remain valid; UI integration adds no migration.

Final RIDE-01 follow-ups: pickup/request/reconciliation/dark cases pass 3/3 after progressive disclosure; Back navigation from search/history passes 2/2; final dark screenshot passes after the appearance modal closes and was visually inspected from ignored .cache/qa/ride-detail-dark-final.png. The first visual capture was taken during the fade and was replaced; Playwright also rotates its output directory, so the passing final artifact was copied before later runs. No test warning was hidden. Final unit suite 37/37 includes documented HTTP 500 SQL rollback handling (40001/55000) versus ambiguous gateway failures, with exactly one RPC call in each case. Final static and Android export results are recorded below.

Final RIDE-01 validation: TypeScript/lint pass. Android Hermes export .cache/export-android-rides-final-transport passes with 1,473 modules, 3.8 MB bytecode in 11.5 seconds; no new native dependency/APK required. Home/rides web pages and native Metro returned HTTP 200. Final native state is signed-in Home, with exactly one cancelled synthetic test ride and zero open test rides.

AI-04 (5 December): unit suite 40/40, three new exact-cost/rounding/input/occupancy cases; focused browser estimate/apply/manual-edit/review test passes in 20.8 seconds. No RPC is sent by the calculator. Live native example passes at 180.00 per person with driver included; no ride/booking/approval/private identity changed. TypeScript/lint pass. Figma D12 screenshot and source controls inspected, using existing components; browser review screenshot uses synthetic values. Android export result recorded below.

AI-04 final Android JS export passed: 1,475 modules, 3.8 MB Hermes bundle, 9.0 seconds, ignored .cache/export-android-fuel-estimate. Existing native app executed the BigInt decimal calculation successfully. No new APK/dependency required.

## AI-01A Eligible recommendation backend - 5 December 2026

AI-04 is pushed/origin-verified as 6d75cc7f85a39e0b4b6447adf531a1b1a39fa3c3. Added and applied additive migration 20261205000400 after a no-conflict development preflight. search_rides and recommend_rides share one current-student/campus/driver/vehicle/departure-validity/seat boundary. Rank the whole eligible set before limiting results; stable score/departure/UUID ordering. Public pickup straight-line proximity or literal waypoint-word similarity, preferred departure and optional budget are deterministic preferences. Rating remains explicitly neutral/unavailable until feedback exists. Weights .45/.30/.15/.10; absent budget redistributes proportionally. Matching never represents safety or road travel distance. Only whitelisted display/match fields leave RPCs; private helpers and direct tables stay denied. Ordinary list fallback is preserved.

Validation: backend 163/163 (eight new formula/ranking/eligibility/coordinate/fallback-grant cases), existing unit 40/40, TypeScript/lint pass. Development metadata 5/5 and all seventeen anonymous REST boundaries pass. No hosted ride/booking/approval was created or changed. Thirteen development migrations now applied; CLI history still needs reconciliation before db push. No app/native dependency added in this slice. Owner confirmed MapTiler Free key saved locally with no billing; never print or commit it. Mobile ranking/preferences and native maps remain next, not completed by the backend. Preserve owner SUPABASE_VERIFICATION_SETUP.md edits.

## AI-01B Mobile recommendations - 5 December 2026

AI-01A is pushed/origin-verified as 6a140aee3e25d6fc6e38b7a38986e619b1d80c58. Find a ride now optionally accepts a public pickup name, preferred Pakistan time and per-seat budget. With preferences, use the protected recommendation RPC; without preferences preserve ordinary departure search. Results hide the search form behind Change search, show brief preference-fit reasons and expose the full explanation only on request. Ratings remain explicitly unavailable/neutral; match points never imply safety. DTO factors/version/reasons/score consistency are bounded and whitelisted; malformed/unavailable ranking falls back once to independently authorized ordinary search. Denial, invalid input, account mismatch and abort do not trigger fallback. No mutations are retried.

Validation: unit 42/42, including real mobile-client-to-actual-SQL ranking and availability/denial/account/abort/malformed-result boundaries. TypeScript/lint pass. Real emulator preference search against development completes without a ride/booking mutation, then returns Home. Initial browser regression: twelve of thirteen passed; new recommendation case failed because the Windows-generated test string replaced the middle dot with '?'. Fixed the test literal with a Unicode escape; focused rerun outcome below. Existing functionality and actual recommendation data had no failure in that case. No new dependency/native module, backend migration or provider secret. Native map key check: expected Android User-Agent style HTTP 200, alternate User-Agent HTTP 403; no value or URL printed.

AI-01B focused rerun passes (1/1, 26.0s), completing coverage of all thirteen ride cases across the regression and corrected-label rerun. The synthetic recommendation screenshot was inspected. Native remains Home; no additional hosted mutation or APK needed.

## MAP-01 completed - 5 December 2026

Native MapLibre 11.5.2 optional public-pin selection is implemented in Offer meeting points and Find preferences. Manual Pakistan place lookup uses at most five whitelisted results and the restricted direct provider key; no GPS/IP/home lookup or backend Auth header. Pin confirmation is explicit, names/point order changes clear stale pins, and price estimates invalidate when points change. Existing SQL publication and ranking contracts validate/store only selected public coordinates. Browser/no-key/module/network/quota failure retains manual landmark use. The unmodified official logo preserves 67x20 dimensions in an 83x48 link target; the 48px info control opens explicit provider/data copyright links, dismissible with Android Back. A selected pin uses one primary confirmation; redundant secondary text is hidden in that native state.

Review: approved D10 (7:1579) metadata/render inspected in Figma session 49ead1dc-bcb7-4a07-96dc-df72bf371af6. Reuse existing Screen, fields, cards, buttons, icons, semantic appearance, comfortable spacing and hidden indicators. Real Lahore station map screenshot was visually checked; tiles, centered pin, proportional logo, readable copy and fixed confirmation are present. No illustrative map is presented as live.

Validation: unit 47/47 including actual coordinate publication/ranking SQL, bounded provider requests/failures and real SVG/SDK JavaScript transforms; TypeScript/lint pass. Four affected ride browser cases pass; two fresh-transformer browser cases pass after the integration fix. Native restricted map render, manual tap, public station lookup, explicit pin application and coordinate recommendation read pass without a hosted trip/booking/approval mutation. Credits contain MapTiler/OpenStreetMap links; Back dismisses the dialog. Browser requests no map/geocoding resources. Initial direct probes: expected User-Agent style 200, alternate User-Agent 403.

Builds: first x86_64 debug build passed in 17m9s; final build with least-privilege manifest/job pools passed in 12m38s. Final installed APK is 124987034 bytes, SHA256 A8812C36F32AE3E07FF81A144F15A02F1C74986F79194E7F1414C9D3ED9651E6. AAPT confirms fine/coarse location and legacy/media storage-read permissions absent. install -r preserved the private sign-in; no app data was cleared. Android Hermes export (one worker) passes: 1556 modules, 4 MB; final refresh after the last small UI condition is recorded below. Native Metro 8084 and browser 8083 are restarted with the corrected transformer; both return HTTP 200, emulator Home retained. npm audit reports zero known vulnerabilities after the existing minimatch override patch to 11.0.10. Owner confirms MapTiler Free/no billing; no paid resource enabled.

Integration/test corrections: concurrent export/native compilation caused memory pressure, so the first export was stopped and repeated with one worker after compilation. Gradle workers did not cap Ninja; CMake compile/link job pools now cap 2/1 per native project. Deduplication exposed a null upstream SVG transformer on lazy SDK JS; an Expo-owned resolver adapter and real transform regression fix this. Development-tool overlay was dismissed before app testing; no account was re-entered. The SDK's initial credit list showed only MapLibre, so explicit provider/data credits were added. Alert's default non-cancelable behavior was corrected. Native visual-helper quoting errors executed no UI; a later capture exceeded its default 1 MB buffer and was repeated with a bounded 8 MB buffer from the same public screen, then the flow completed. No failed attempt is counted as a passed native check.

This completes public pin selection and its matching/publication integration, not all map features or the application. Next: authorized ride/search map previews and graceful route/waypoint presentation, then private chat/calls and notification dispatch. Routing entitlement, two-account native booking/trip completion, physical-phone/media measurements, Google OAuth, feedback/staff operations, quota/retention/reconciliation and final release APK remain open. Preserve the owner's SUPABASE_VERIFICATION_SETUP.md changes; commit/push only this coherent task on develop and verify origin.

MAP-01 final refresh: current Android Hermes export passes after the last UI condition (1556 modules, 4 MB, entry-8ffa7d9283f232bba3c65a6d57a36e62.hbc). Final TypeScript/lint pass. Public map screenshot inspected; native visual/credits/manual-tap flow completed through explicit pin confirmation and coordinate matching, then returned Home. Both local previews HTTP 200.

## MAP-02 Authorized ride/search previews - 5 December 2026

MAP-01 is pushed as dc816b8fd06ec451b3f6e0f7f712f753d34051cc. Added/applied migration 20261205000500: get_ride_map reuses participant/visitor authorization plus current student/original-campus scope; discovery maps intersect the current ranked result IDs with server-rechecked eligible rides. Return only ordered deliberately published public pickup coordinates/labels. Never join private address/verification tables. Bound IDs to fifty and points to eight, preserve requested result order, omit foreign/full/revoked discovery rides. History maps require current student/original-campus status; ordinary ride history remains unchanged.

Find results > Explore pickup maps and trip > View pickup map show focused previews with complete landmark lists. Missing pins/provider failure/browser use the list. The renderer fits all pinned stops and connects them with dashed lines explicitly labelled as public waypoints, not road directions or tracking. Close/unmount/background aborts reads and clears data; reopening reauthorizes. No new native dependency/APK. Approved P04/P06 metadata/render reviewed in Figma session 6ae1d277-e04a-4b9f-a8e0-233fb8476815.

Validation: backend 168/168, unit 48/48 (actual mobile-to-SQL map contract), three focused browser cases, final TypeScript/lint and Android export pass (entry-d4ade3d9aa94dc14151fe62fe3a149a8.hbc, 4 MB). Hosted metadata 4/4 and nineteen anonymous ride API denials pass. Corrected the SQL test bridge to bind UUID arrays as arrays instead of JSON text; production PostgREST input was correct. Fixed SDK camera bounds to the documented flat four-number tuple and React Compiler dependency lint. No booking writer changed; prior twelve real lock races remain historical evidence, not rerun here.

Native integration limit: original emulator snapshot was stuck offline. Graceful console stop and cold boot without snapshot load/save restored it, preserving userdata without a wipe. The app is at sign-in; owner private approved-driver sign-in requested. Live preview publication/cancellation script stopped before any publication, so no new hosted ride/approval mutation occurred. A native two-public-pin render test remains pending the owner session; do not claim it passed. Native/web Metro restarted on 8084/8083. Optional documented routing probe with the restricted Free key returned HTTP 200 and a route; no billing changed. Road-routing UI is optional and not connected; current dashed waypoints remain accurately labelled.

Fourteen additive development migrations applied; reconcile CLI history before db push. Commit/push this validated map slice with the explicit live-test limit, excluding the owner SUPABASE_VERIFICATION_SETUP.md edit. Next implement protected messaging, unread/reconnect/block and private refresh hints. Supabase private-channel dashboard setup and native driver sign-in are pending user replies; neither is a reason to stop independent backend work.

## CHAT-01 Protected messaging backend - 5 December 2026

MAP-02 is pushed as 8096a96bd0bb880a12b04098f340dc20d83f8dd8. Added/applied migration 20261205000600 with protected booking-linked text messages, sender-derived client-UUID deduplication, bounded ordered history/inbox/context, monotonic owner read cursors and reciprocal owner-controlled blocks with operation receipts. Current campus/student/driver/vehicle and booking state gate sends; closed trips retain authorized read-only history, changed-scope/revoked actors cannot read, and active drivers cannot initiate messages. Profile/directory/ride/booking locks and per-pair serialization enforce revocation/block/cancel ordering. Bodies never enter Realtime or notification payloads; private per-account channels carry empty refresh hints and each body read reauthorizes. Repeated read cursors are no-ops, avoiding hint/ack feedback loops.

Pilot guards: 2000 characters/8000 UTF-8 bytes per message; 30 new sends/minute/actor, 200 messages/booking, 5000 total; 30 block operations/minute/actor and 1000 total, serialized by a private budget row. Minimal per-thread message notifications and versioned private retry outbox commit with messages. No FCM dispatcher, media or E2EE claim. Transport failure cannot roll back durable content. Public API roles including service_role cannot directly read/write message/block/read/budget/receipt tables.

Validation: backend 180/180, existing client unit 48/48, final static checks pass. Seventeen real PostgreSQL 17.12 races with distinct backend PIDs and observed blocking pass, including five new chat/revocation/read-cursor cases; the test-owned container was removed. Development metadata 9/9 and ten anonymous chat API denials pass. Owner confirms Realtime Allow public access is off; no new service key, dependency or billing setting. Fifteen migrations are applied; reconcile CLI history before db push. The mobile inbox/thread client and live two-account message delivery remain next, so this backend alone is not a completed chat experience.

Native MAP-02 follow-up now passed: after owner private sign-in, the cold-booted emulator was found running the old 99068383-byte APK without MLRNCameraModule. Reinstalled the exact verified 124987034-byte APK with -r and retained the owner session. A normal driver workflow published one clearly synthetic zero-PKR one-seat ride with two explicit public station/campus pins, rendered the authorized fit-bounds/dashed map and full stop list, then cancelled it. Screenshot visually checked. Read-only aggregates confirm two historical synthetic rides, two cancelled, zero open, two publication and two cancellation audits. No approval/private evidence changed; emulator returned Home.

Commit/push CHAT-01 separately on develop, preserve the owner's setup-guide edit, then implement approved inbox/thread UI with private hints, reconnect synchronization, uncertainty handling and block/read-only states. Live recipient/device tests remain mandatory and unclaimed.

## CHAT-02 client/integration checks - 5 December 2026

- Unit 54/54: six new actual-client/actual-SQL tests cover sender/recipient exchange, exact deduplication, unread, blocks, account/abort guards, 61-message paging with sequences above 2^53, malformed/private DTO rejection and uncertain responses. Test-only savepoints isolate expected SQL failures; no production authorization was relaxed.
- Browser 32/32 across chat, portal and rides; three additional explicit retry, missed-hint reconnect and narrow conversation tests pass 3/3. Seven chat cases total use isolated synthetic Auth/RPC/WebSocket fixtures and assert private own-account subscriptions. These are not live two-account delivery measurements. Initial two test failures came from the inbox accessibility name including an unread suffix; fixed locator and all affected cases pass.
- Final TypeScript/lint and Android Hermes export pass: entry-c4bd5dec5e78e05724725c2a3fc0ed22.hbc, 4 MB. No native module change/rebuild needed.
- Real signed-in Android driver: Messages opens, private channel reports Live updates, empty state and Find a ride render, no password field/redbox. Guarded screenshot inspected. 320px browser screenshot shows readable body/timestamps, centered 48px send control, hidden indicators and no horizontal overflow.
- No live hosted message or second-account approval was created in this slice. Owner preparing the isolated student2 browser session; reviewer MFA stays private. Two-account native delivery/unread/reconnect/p95 and physical-phone tests remain open.

## Live paired chat/lifecycle and NOTIF-01 - 5 December 2026

Real development test: owner-authenticated web student2 submitted five watermarked synthetic fixtures; an independently owner-authenticated MFA reviewer inspected/approved the exact request through the app. Android driver published a zero-PKR one-seat test ride, accepted the web request, started and completed the synthetic trip. Bidirectional private chat, one-unread missed-message recovery, reciprocal block/unblock, active-driver composer restriction and completed-history read-only states pass. Aggregate audit: ride_completed=true, booking_completed=true, messages=5, distinct_client_ids=5, both_read=true (incoming messages), pair_unblocked=true, open_synthetic_rides=0. No passwords, MFA codes, keys or private evidence were printed/screenshot. This is Android plus web, not two physical/native phones or a p95/HD result.

NOTIF-01: backend 185/185, unit 58/58, 18/18 independent-connection PostgreSQL races with observed blocking, hosted metadata 6/6 and 2/2 anonymous notification denials (401). Existing owner/table policies remain enforced; new RPCs recheck current student/campus. Tests pass for stale versions, repeated reads, pages with equal timestamps, campus boundaries, anonymous requests, suspended users and empty hints. Client tests cross the actual SQL contract. Chat/notification/portal browser suite 21/21 passes; final three focused cases cover role-neutral wording and unavailable state. Static checks and Android export pass (entry-98254ba666d949c95217b753d73202ce.hbc, 4 MB).

Native actual notification records render with generic titles, readable dates, centered icons, hidden indicators and unread dots. Tapping the real message event acknowledges its version and opens independently authorized completed-trip history. Back/Home bell entry passes. Several UIAutomator idle/hierarchy attempts failed under load; later guarded reads/navigation pass without clearing data. SQL/transport code was not weakened. The race-wrapper parser, temporary initdb readiness check and overly strong own-send read-cursor audit were test/helper defects corrected before recording passing results. No FCM/LiveKit delivery claim.

## CALL-00 native compatibility - 7 December 2026

Pinned native LiveKit/WebRTC build passes (12m4s). New APK installed -r and retains the driver session/Home. APK 130542927 bytes, SHA256 AD73B474B61E9DA5603E10959189E050343E3436B2D805E0EDF96C49532270D5. Manifest permits camera/microphone for the approved call feature; location, media-read and screen-share permission remain absent. Native Hermes probe registers WebRTC, constructs a peer, adds receive-only audio/video transceivers, produces an offer and closes it: registered/audioOffer/videoOffer=true; capturedMedia/joinedRoom=false. No SDP/ICE credentials, private app state or provider tokens were returned. Origin header and Promise handling corrections were test-helper fixes.

Unit 58/58, actual native SDK/SVG transforms, final TypeScript/lint and focused browser portal 3/3 pass. Owner Free/no-billing confirmation persists; local read-only provider authentication succeeds without a room/media session. Backend secret-name check confirms three configured server variables without values/digests. A native build and local offer do not prove two-device media, HD, permission fallback or performance. Those remain CALL-01 and later acceptance gates.

## CALL-01A signaling - 7 December 2026

Full backend 197/197 and client unit 58/58 pass. Twelve new SQL cases cover disabled/unhealthy worker, derived participants and recipient acceptance, exact retries and owner reconciliation, busy/decline/cancel, ring/accepted deadlines, block/suspension/trip/directory/licence/vehicle retirement, invitation limits and denied direct/anonymous/cross-campus access. The history-expiry test was corrected to locate its deliberately backdated call by ID, rather than assuming list position.

Twenty-one actual PostgreSQL races pass with independent backend PIDs and observed blocking. The caller-busy case uses separate rides, exercising the shared call mutex instead of only a common ride lock. Committed block denies waiting acceptance; concurrent acceptance retries create one receipt. Eight hosted metadata flags pass; all six anonymous signaling RPCs return 401. Media remains disabled in development until provider cleanup/admission is ready. These checks establish signaling and private cleanup production only, not actual provider disconnection or media quality.

## CALL-01B trusted provider admission and cleanup - 7 December 2026

Backend 221/221 and existing client unit 58/58 pass. Ten new admission SQL cases cover accepted-only participants, pseudonymous bounded tickets, final reauthorization, end/block/tenant/scheduler/expiry denial, twelve-ticket spam guard, direct API-role denial, exclusive expiring leases, revision acknowledgments, repeated twelve-minute cleanup, connection observations and expiring dispatch proofs. Thirteen injected HTTP cases cover online Auth, strict payload/size/origin gates, final denial without leaking tokens, provider errors, worker authority, stale acknowledgments and bounded real-worker wake. Three offline Deno SDK cases verify cryptographic token claims, twenty-second TTL/source/admin restrictions, invalid-TTL rejection and explicit revoke-before-delete request ordering. Both Deno endpoint checks and TypeScript/lint pass.

Hosted admission metadata 8/8, scheduler/worker flags 10/10 and sixteen public boundary denials pass. Actual scheduled worker/provider heartbeat succeeds while calling remains disabled. Extensions and Vault seed are configured in development only. Initial platform-owned queue ACL checks correctly failed; postgres cannot revoke supabase_admin's PUBLIC grants. Replaced permanent header credentials with thirty-second proofs, rotated the Vault seed server-side and verified net is not exposed by REST (406). Do not claim those queue ACLs are sealed. Original CLI deployment option --project-ref was unsupported in 3.5.0; inspected help and used --remote with explicit development targeting.

The first Docker startup exceeded its twenty-second timeout under concurrent load and left a test-labelled network-isolated container. Verified its image/label/no ports/no mounts, removed only that container, raised startup allowance to sixty seconds and reran. Existing twenty-one real PostgreSQL races passed after correction; the final run additionally exercises call-end versus ticket confirmation and competing cleanup leases. Final outcomes are appended below. Test environment initially needed BUF_BIGINT_DISABLE in its explicit Deno environment allow-list; the offline test then passed without network/capture permission. No failed attempt counts as acceptance.

No media client, actual participant removal, five-minute physical-call measurement, negotiated 720p/HD, camera/microphone fallback or physical-device p95 is claimed by this backend slice. Keep calling disabled until CALL-02 integration and its actual live tests pass. The verified native APK did not require rebuilding for server-only changes.

CALL-01B final concurrency validation: all twenty-three actual PostgreSQL 17.12 races pass with independent backend PIDs and observed blocking, including call end versus final ticket confirmation and exclusive worker lease claims. Disposable container/data removed. Read-only hosted idle check confirms a fresh scheduler, no recent HTTP dispatch, zero live calls and disabled media. Added direct global pilot-cap/unattended-join coverage; its first fixture used two clock_timestamp calls one millisecond apart and exceeded the exact ring constraint. Corrected the synthetic insert to one statement timestamp and shifted all accepted-call timestamps together; eleven admission cases then pass without relaxing production constraints.

## CALL-02 client integration - 8 December 2026

Backend 221/221 and unit 67/67 pass. New client tests exercise actual SQL call DTOs/acceptance/reconciliation, current account and disabled-service gates, malformed deadlines/hosts, exact uncertain references and monotonic cleanup-aware countdown. Shared-channel tests verify ref-counted call/chat/notification listeners, late-auth teardown and changed-account denial. Mobile TypeScript/lint pass after isolating the server's Deno test file from the mobile toolchain; Deno checks remain separate.

Final browser regression 27/27 passes across six call cases, seven chat cases, three notification cases and eleven portal cases. Covers centered public-context invitations, decline/end without premature token requests, exact retry/reconciliation, failed admission without fake Connected state, 320px touch/layout, shared messaging/reconnect/block and portal account states. Initial test used the wrong Home test ID. A later fixture received an empty WebSocket frame; guarding empty control input made the retry case pass twice, followed by a completely green 27-case run. Sandbox server teardown timed out despite six passed cases; repeated outside sandbox and verified clean completion. Initial Hermes compiler execution was permission denied in sandbox; outside-sandbox export passes. Final Android export: entry-fbbe511b3814b882678aae515e14139c.hbc, 6.2 MB.

Hosted client metadata 6/6 and seventeen public denials pass. Current installed calling-SDK APK reaches signed-in Home and protected call controls; no native dependency changed or APK rebuilt in this slice. Actual synthetic ride publication and student request succeeded. First invitation expired while awaiting tool approval. Another audited call was caller-cancelled before acceptance, with zero tickets. Final paired helper retained the browser connection but stopped at voice-connected; no successful live voice/video, native permission/route, camera fallback, cap/revocation-under-media, physical-device p95 or HD result is claimed. Do not describe the failure as a proven SDK or permission defect.

At the owner's wind-up request, call initiation was disabled, scheduled cleanup kept active, and the synthetic ride was cancelled through the driver's UI. Emulator returned Home. Final closeout audit is appended once verified. This is validated client integration under a disabled server feature gate; actual media acceptance remains unfinished.

Final closeout read-only audit passes: media_disabled, no_active_calls, ride_cancelled, booking_cancelled and provider_rooms_absent are all true. Three synthetic call records remain as honest history; no call record was deleted or approval changed. No successful live media claim.

## CALL-03 permission lifecycle - 11 December 2026

Eight native-adapter tests pass against the actual transpiled mediaPlatform.native.ts with mocked Android permissions, AppState and audio SDK: delayed grant/resume, ordered video permissions, mic/camera denial, abort during dialog, bounded real-background wait, abort listener cleanup and refusal to prompt from background. Full client suite 75/75 (23.4s), six calling browser cases pass (1.5m), TypeScript/lint and diff whitespace checks pass. Existing media rooms still tear down on background; the exception is limited to initial permission setup before room creation. No backend or eligibility guard changed. The last-call audit found accepted=true, callee end after three seconds, issued_tickets=0; this motivates the fix without proving a complete live-media diagnosis. Calling stays disabled pending native paired acceptance.

## FCM-00 setup validation - 11 December 2026

Six local configuration checks pass with credential contents suppressed: JSON service-account type, project association, RSA key parsing, matching service-account email, exact Google token endpoint and expected Android package. Owner confirms Spark/no billing and V1 enabled. git check-ignore confirms both Android configuration and private cache server file are ignored. The initial expected path was absent because File Explorer added a second .json suffix; corrected the filename within the workspace, with no overwrite. No OAuth token exchange, send, deployment or delivery test was performed. This is setup validation only.

## APK-01 standalone validation - 11 December 2026

Corrected ARM64 preview build passes in 4m2s, 932 actionable tasks (34 executed, 898 up-to-date). First native compile/resumed package passed in 9m55s but its direct-APK loader failed on x86 ARM translation. The failure was identified before distribution: libreactnative.so was actually bundled, installed ABI was arm64-v8a and the crash occurred in SoLoader before JS/authentication. Preview-only legacy/compressed JNI packaging resolves that observed launch issue. No dependency, backend permission or signing authority was weakened.

scripts/verify-android-preview.ps1 passes signature, zipalign -c -P 16 4, bundled code, non-debuggable/test signing, ARM64-only, package/minSDK24, camera/mic and absent fine/coarse location/storage-read checks. All three known local server credential checks pass (LiveKit API key/secret and FCM PEM, including escaped/body-line variants). This is a known-key check, not an exhaustive secret-proof or physical 16KB-page test. APK is 32,911,487 bytes, SHA256 6D782E3308C5CCC6852111AA3272F607F47BB4CF06861ACB7E764E614EDE050B; bundled app code 5,085,412 bytes includes CALL-03. Public client configuration is intentionally bundled.

Compared the actual installed APK certificate before install -r; it matched. No uninstall, clear-data or wipe. Standalone Home, Requests and Account flags pass with native Metro off, no bundle/runtime error and zero password fields; screenshot visually inspected. User received the ignored local APK link. Physical-phone installation, call connection/controls/HD/latency and FCM delivery remain untested. PowerShell build/verification parser and diff whitespace checks pass. No source changes after the already-green 75 unit/six browser/static CALL-03 validation.

## FCM-01 registry verification - 11 December 2026

Full isolated backend 229/229 passes (32.9s). Eight registry cases cover disabled setup, exact retry/proof hashing/minimal DTOs, account transfer and stale logout, token rotation/expiry renewal, revoked-student opt-out, all table/RPC role boundaries, per-account caps and malformed proofs/tokens. Real PostgreSQL 17.12 race suite passes 26/26, with observed independent lock overlap for all three new registry scenarios: transfer, duplicate token claim and active-device limit. Initial run failed before schema execution because Docker was off; after starting the existing engine the full rerun passed and the isolated container was removed. Hosted nine metadata flags and three anonymous denials (401) pass after applying the additive migration. No hosted registration, token retrieval, secret upload, push send or native module change was performed. JS syntax/diff checks pass; existing CALL-03 static/unit/UI evidence remains separate. Push is disabled, so no delivery claim.

## FCM-02A transport verification - 11 December 2026

Seven transport cases pass: verify the actual RSA assertion/signature/scope/expiry and cache renewal; exact generic payload/Android privacy/expiry/package contract; one explicit-401 refresh versus no automatic ambiguous resend; UNREGISTERED-only invalidation; malformed/oversized/private provider error suppression; fixed endpoint/project/key boundaries; invalid token/urgency/expiry rejection before any request. The full backend run passes 236/236 (36.0s); final package-restriction focused rerun passes 7/7. Deno 2.9.6 check/lint and JS syntax/diff checks pass. npm run check:fcm-server confirms projectMatches=true, googleOauthAuthenticated=true, fcmMessagesSent=0 and no credential values printed. No FCM send or worker/native delivery test; registry remains disabled. Previous 26 real SQL races remain valid because this task changes no SQL/locks.

## WEB-01 localhost regression recovery - 11 December 2026

Reproduced the owner-reported unknown-module SSR failure (860, then 961 after a clean watch-mode restart). No reinstall or blind SDK upgrade. A clean non-watching CI=1 server, matching the passing test harness, renders the browser app without the error; Home, sign-in and notifications each return HTTP 200. Fresh browser helper observes unknownModuleError=false and the welcome action renders. The initial 40-second cold HTTP request timed out while bundling; after the stable-mode rebuild the route checks all passed. This establishes a review-mode workaround, not a universal watch-mode bug fix. Added a reproducible Windows review wrapper; PowerShell parser/package JSON/diff checks pass. App/runtime/backend behavior is unchanged, so previous unit/backend/race results remain applicable; no redundant logic tests were added for a launch wrapper. The page reload clears memory-only web authentication; owner restores it privately. Standalone native Home continues independently.

## CALL-04A live paired checks - 11 December 2026

Actual ARM64 standalone emulator + separately signed-in Student2 browser: voice Connected, remote audio attached, browser microphone off/on labels and authorized UI end pass. Video connection/publication is partial evidence: initial Connected snapshot had one video/no audio element; later service-side samples show exactly p0/p1 active with one unmuted audio and video publication each. No decoded receiving, HD, acoustic quality, native speaker routing or latency result is established. Initial camera permission was accepted with emulated input; no host microphone was captured.

QA limitations corrected: avoid redundant uiautomator dumps before taps; parenthesize the PowerShell connecting label before building a diagnostic dictionary; handle response promises immediately to avoid a dangling timeout. A missing end-action receipt was checked first, then the exact operation was retried explicitly and reconciled (HTTP 200). Later fixture audit found ride=completed, booking=expired, departure still future and both student approvals current. Closed eligibility explains unavailable later conversations; do not count those as a new media pass/failure or rewrite history. Final scoped cleanup audit passes media_disabled/no_active_calls/ride_closed/booking_closed/provider_rooms_absent, with four retained call records. Fresh receiving checks and passive-session cleanup regression remain next; no release-ready claim.

## CALL-04B session ownership - 13 December 2026

TypeScript/lint and eight focused calling browser tests pass (1.2m). New cases use the actual provider/UI with an existing accepted call: a passive session backgrounds without a join/end request, while a session that explicitly joins and receives a denied admission issues exactly one end on background. Both native-web AppState and visibility handlers may fire; clearing ownership before cleanup deduplicates them. The six existing call/uncertain-response/layout cases also pass. Local capture teardown remains unconditional; server policy and SQL were not changed. Shared standalone APK has not yet been rebuilt with this source fix. Controlled development calling was disabled successfully at resume; no live media acceptance is inferred from fixture tests.

## STAFF-04 scoped workflows - 13 December 2026

Full backend 280/280 (64.2s), client 96/96 (30.9s), TypeScript and lint pass.
Nine SQL and nine HTTP cases cover scoped report/context reads, signed MFA,
restricted-account appeals, expired-verification restoration, actor/role guards,
aggregate suppression, exact retries and trusted result reconciliation. Four
actual PostgreSQL staff races pass with independent sessions and observed
blocking: duplicate review, competing decisions, committed role revocation and
duplicate role assignment. Three feedback and 29 earlier races are separate
runs, not a new full 36-case execution.

All 24 distinct affected staff/account browser scenarios pass across initial
23/24 and one focused rerun. The first system-assignment case caught a disabled
button: a DD/MM/YYYY field was passed to an ISO-date helper. It now validates
Pakistan end-of-day through the ride date parser and enforces future/90-day
bounds; the unchanged scenario passes. Inline private expiry keeps case/decision
stage, clears private text/reason and resumes current authorization. Narrow
coordinator layouts and suspended-account appeals are covered.

Deno check/lint pass. The additive development migration and endpoint are
deployed; ten hosted metadata flags and nine public/forged authority denials
pass. No real user was suspended or assigned privileges by these tests. Signed
live staff interaction and final APK screens remain integration acceptance.
The six moderate SVG-toolchain advisories documented at FCM-03 are not fixed
by this task; no untrusted SVG upload is introduced.

## DISCOVERY-02 required hard filters - 13 December 2026

Five SQL and two actual-client/SQL cases pass, including hard origin/window/
price/seats, free contribution, eligible actual ratings versus unrated drivers,
missing/unrounded public-pin distance, malformed/anonymous/service/cross-campus
and revoked-vehicle denial, and a matching candidate beyond fifty exclusions.
Client account checks and failed endpoint behavior cannot fall back to unfiltered
results. All 20 ride browser scenarios pass (3.0m), including 320px layout,
48px filter control, preserved/cleared choices and missing-pin feedback.
TypeScript/lint pass. Five hosted filter metadata flags pass after applying the
additive development migration. Native filter acceptance remains for rebuild.
Stable review HTTP 200 has no unknown-module/resolution error after restarting
only the identified project Expo process to include newly added files.

The final screenshot wait initially matched two nested dialog roles and failed
strict matching; targeting the named rating sheet fixed the test helper. The
focused scenario then passed and the 320px rendered form was visually reviewed.
Public anonymous filtered search returns 401. This does not change the earlier
20/20 functional result or imply native acceptance.

## OPS-01 synthetic recovery - 13 December 2026

npm run test:recovery passes on real isolated PostgreSQL 17.12. pg_dump exports
schema/data/grants/RLS/constraints/sequences; restore into a second empty local
database preserves all 47 table fingerprints. RLS, cross-campus/private identity
denial, one exact acceptance/audit and cancellation seat restoration pass. No
host ports/mounts/network, .env, provider secrets or hosted access; only its
labelled container/tmpfs data were removed. This does not back up hosted Auth,
Vault/encryption keys or Storage binary files. JS syntax check passes.

## APK-02 and live push acceptance - 13 December 2026

Incremental standalone ARM64 rebuild succeeds in 3m9s (933 tasks, 25 executed).
APK bytes 33,618,861; SHA256 6B5F498012C79B35FBD7A75B36B5395C81737A2302C6B3458E04041636DAFB41;
JS bundle 5,271,264 bytes, source bf3cf39 (feedback/staff/filters/calls/push).
Signature, 16KB alignment, non-debuggable/test certificate, minSDK24, ABI,
package, camera/microphone, absent GPS/storage-read, and three known server-key
checks pass. Prior preview retained; installed certificate matches and install
-r preserves the approved driver session. Missing emulator Android services
required a non-wiping cold boot; activity/input readiness then passed.

Student2 privately signed in to the separate synthetic-media browser. A genuine
zero-PKR ride publication/request through native/web UI produced one successful
private FCM delivery receipt, zero pending/failed receipts and a SathChalo OS
notification while Android was backgrounded. The generic body was observed;
tapping opened authenticated Notifications/Phone alerts with no media controls
or sign-in form. Tokens, private content and provider responses were suppressed.
No physical delivery, denial or opt-out acceptance is inferred.

Paired video: native Connected true, no permission/interruption state and remote
audio ready. Decoded remote video wait failed; protected end succeeded, actual
terminal record shows caller end 46 seconds after acceptance and two issued
tickets. No HD or receiving-video pass. App-scoped logs report codec/EGL flags,
including a goldfish VP8 decoder, but not a proven root cause. A documented
SwiftShader retry and physical USB device check remain. Google documents the
software-rendering option: https://developer.android.com/studio/run/emulator-acceleration .

## OPS-02 evidence retention - 13-14 December 2026

Nine focused SQL/HTTP cases pass: final-review age/deadline/status/hold filters,
one-use proof/lease binding, canonical paths, actual object absence before
completion, one atomic audit, role denial/expiry, pause/headroom authorization
and partial failures without a false acknowledgment. The first test assumed
student precedes driver for tied deadlines; selecting by kind corrected the
fixture without changing production order. Deno check/lint pass.

Two real PostgreSQL races pass with independent blocking: committed hold excludes
a waiting claim; earlier claim rejects a later hold during its bounded lease.
Worker, hourly SQL schedule and two additive migrations are deployed, deletion
disabled. Ten metadata and six public denials pass. Dry run: zero due/held/
completed requests; no hosted deletion or hold/date change. The final guard is
additive; the already-applied initial migration remains unchanged.

Pre-guard full backend 293/293 and client 98/98 pass; the added guard case passes
in the focused run. Final combined results follow. Native opt-out removed the
active registration (zero), but its helper did not confirm the final UI state.
A synthetic incoming-call alert accounts for a second sent receipt. Video
retries did not add acceptance. Launcher-only ANR was closed without clearing
app data. The suspected busy guard is not reproduced: its new lifecycle/exact-
retry browser test passes unchanged production code.

OPS-02 final backend regression passes 294/294 (213.3s) against the complete
ordered schema including the additive guard. Client 98/98 and TypeScript/lint
pass. Combined PostgreSQL concurrency is still running; its previous focused
hold/claim results remain separate evidence.

## CALL-05 availability recovery - 14 December 2026

The new transient get_call_setup failure scenario failed before implementation:
call controls stayed hidden for the entire 22-second recovery wait. Foreground
read recovery now retries failed availability after five seconds, refreshes a
known result once a minute, and cancels reads/timers in background. No invitation,
room admission or capture is automatic, and server authority is unchanged.
All ten call UI cases pass (3.1m); TypeScript/lint pass. The preceding nine-case
run had one cold/resource-pressure timeout and eight passes; the final full ten
includes that scenario and passes. Existing background exact-reference behavior
also passes; it was not changed speculatively. Native updated APK is next.

Final combined real PostgreSQL suite passes 38/38 with independent sessions and
observed blocking. Backend 294/294 and client 98/98 remain the latest full runs.
The read-only deployed schema audit matches 982/982 migration contracts, with
zero changed/missing/extra entries and zero application rows read. PostgreSQL
18's NOT NULL catalog representation is normalized through attnotnull column
checks; three scheduler bodies remain covered by their dedicated checks.

## OPS-03 schema history, budget and recovery - 14 December 2026

Read-only schema comparison matches 982/982 contracts, zero missing/changed/
extra entries and zero application rows read. Includes function definitions/
grants, view definitions, column SELECT/write grants, constraint validation,
index readiness, triggers/RLS/enums. Initial false differences came from
PostgreSQL 18 NOT NULL catalog rows (already compared via attnotnull) and the
setup-only warmup function; correcting the reference preserves checks rather
than weakening hosted policy. Three scheduler bodies use dedicated checks.

Fresh schema verification preceded official CLI migration repair: 28 applied
versions recorded, zero application DDL reapplied/data changed. Independent
check:history then confirms 28/28 matched, zero unrecorded. Pilot aggregates:
3 accounts, 7 rides, 4 bookings, 281,091 evidence bytes, 17,757,875 database bytes;
no 50%/80% threshold crossed. Provider egress/media/map billing dashboards are
not measured by this query; no billing/permission/data change was made.

Final synthetic pg_dump/restore passes with 49 identical table fingerprints,
RLS, cross-campus/private identity denial, exact retry and restored seats.
Only its network-isolated temporary container/data were removed. No hosted
export, Auth/Vault or binary Storage backup is claimed. Operator-script syntax
and actual live read-only runs pass.

## APK-03 and final credential audit - 14 December 2026

Source c092a29 standalone ARM64 build passes in 4m2s (933 tasks, 25 executed).
The current APK is 33,620,065 bytes, SHA256
C7BE911A16277FADA60C7E2CE1684AB7AF4065FC9C799C48A6D02DAA0854378B;
bundled app code is 5,272,468 bytes. Signature, 16KB ZIP alignment, release
non-debuggable/package/permissions, three known server-credential checks and
matching-certificate install-r pass. Existing emulator data were retained.

USB exposed no ADB interface and owner wireless pairing was unsuccessful.
A temporary 15-minute local Wi-Fi server served only the immutable, SHA-checked
APK; project/credential paths returned 404. The owner confirms installation
and approved driver Home on Redmi Note 13. This is owner-confirmed installation,
not an automated physical-media result. No phone credentials/UI were extracted.
The old fixture is now past departure; preserve it and use a fresh normal-UI
synthetic booking for phone calls. The emulator's restored session currently
needs private sign-in; no test write or approval bypass was made to fix it.

Full-history Gitleaks scanned 76 commits / about 2.97 MB: zero remaining
findings after inspecting one recovery-limits prose match in historical
16b2fc1. An exact fingerprint records the reviewed English sentence about
backup exclusions, with no assigned credential; no path-wide exclusion or
history rewrite. Final npm audit reports six moderate SVG/toolchain entries,
zero high/critical. Do not force incompatible upgrades; only trusted bundled
SVGs are accepted, and dependency remediation remains documented.

## CALL-06 physical-phone receiving - 14 December 2026

Owner published a fresh future synthetic zero-PKR one-seat ride on Redmi Note
13. Student2 requested it through the authenticated PC UI; private conversation
loaded. The previous past-departure fixture/history was retained unchanged.
The stalled localhost process was replaced only after ownership verification;
stable CI review returns HTTP 200 without the unknown-module error. Stopped
only the test AVD to free memory, retaining its data. Owner privately restored
Student2 after reload; no authentication storage/token was extracted.

First phone invitation was cancelled without acceptance. The next was accepted
but only the driver received admission; the unattended worker ended it after
22 seconds, with no both-connected result. A later controlled attempt observed
request HTTP 200, one admission 503 followed by 200, and actual connection.
These unsuccessful attempts remain recorded; no authorization/cap was relaxed.

Successful phone/browser video sample: remote inbound video 46 decoded frames,
96,931 received bytes, 360 x 640 and zero lost packets. The DOM remote element
had 44 presented frames/readyState 4. Remote audio was playable (14,028 bytes,
zero lost packets). Browser fake-camera local capture was 1280 x 720; outbound
layers included 640 x 360 and 320 x 180. No host microphone or media recording.
PC mute/unmute passed. Protected caller end succeeded; authoritative status is
ended, two issued tickets, both provider participants connected, 17 seconds
from acceptance to end. Scoped read-only cleanup confirms no active calls and
all three retained fixture rooms absent. Owner phone reception confirmation
and remaining controls/permission/weak-network/revocation/cap checks are separate.
No received-HD, repeated setup latency, p95 or second-Android-phone claim.

The final all-ref Git scan now covers 77 commits / about 2.98 MB with zero
findings; the completed QA documentation checkpoint is dc5425e, pushed and
remote-verified on develop. Main remains 254408e and PR 1 remains draft.

Phone owner subsequently confirms receiving the PC video but not hearing its
initial audio. Do not mark bidirectional audio passed. A known 440 Hz synthetic
source with nonzero RMS (about 0.056) is now used to distinguish input silence
from phone routing. No host microphone or personal recording is involved.

The physical voice cap attempt connected for 114 seconds, then the callee's
protected end was recorded 121 seconds after acceptance with two issued tickets.
It ended before the automatic cutoff, so that acceptance is unverified. Other
missed/partially admitted attempts remain in history; no fresh writes bypassed
eligibility or rewrote old fixtures.

Admission timing correction: read-only local provider samples at a 1.5-second
timeout completed in 1,421 / 1,042 / 1,341 ms with one timeout at 1,503 ms.
Four four-second samples completed in 611 / 641 / 651 / 704 ms. These local
measurements do not identify the cause of every earlier Edge 503.

A new 1.9-second synthetic provider regression fails against the old adapter
and passes after assigning only room creation a four-second timeout. The same
test verifies cleanup still fails at its original short 1.5-second bound.
All four offline adapter tests, thirteen HTTP cases, both endpoint Deno checks
and focused Deno lint pass. Corrected two existing require-await style issues;
token-signing behavior is unchanged. Deployed only the development call-session
endpoint after final checks. No mobile rebuild, schema/role/secret/billing
change, failover, automatic admission retry or token/call-limit extension.

Final phone listening confirmation: owner initiated a voice call from Redmi
and reports hearing the steady PC test tone. Authoritative audit confirms the
caller is the driver, two issued admission tickets and both provider identities
connected. The PC callee ended it ten seconds after acceptance. The receiver
helper missed its intended invitation window; no automated exact 20-second
sample is claimed. Owner-confirmed phone audio plus prior received phone audio
on PC and video observations provide reception evidence in both directions.
Physical routing/denial/weak-network/live-revocation/automatic-cap and repeated
latency/resolution measurements remain. No HD/p95/release-ready claim.

The server fix is pushed/origin-verified as d2422609afb23527bc097a9ba32f628eaec510a2.
All-ref redacted scan now covers 78 commits / about 2.99 MB, zero findings.
Latest pilot inventory: 3 accounts, 8 rides, 5 bookings, 281,091 evidence bytes
and 18,159,283 database bytes; no 50%/80% threshold crossed. Its one live call
was the owner-initiated trial during measurement; final cleanup is checked
separately. Push registrations were zero; deletion stays disabled.

Final read-only cleanup: no active calls, all ten retained synthetic fixture
rooms absent. Final pilot inventory: zero active calls, zero push registrations,
8 rides / 5 bookings, 281,091 evidence bytes and 18,192,051 database bytes, below
all review/pause thresholds. Calling/push remain enabled for the owner's
controlled synthetic pilot testing; evidence deletion is disabled. The fresh
open test ride/pending booking and all history are preserved. No provider
usage/billing dashboard or production-release approval is inferred.

## AUTH-07 refresh/logout coordination - 14 December 2026

Two tests against the actual pinned Supabase SDK and app client factory failed
before the change: local logout did not complete while a synthetic refresh
response was held, and parallel refreshes made two requests. Both pass using
the SDK default coordination. A late successful rotated response does not
restore the logged-out account; parallel refreshes share one request. Only
synthetic credentials and an in-memory fake SecureStore/fetch were used.

Full client 100/100 (26.8s), TypeScript/lint and all four affected auth browser
scenarios (56.9s) pass, including offline local logout. No hosted credentials,
account or policy changed. Browser fixtures use an isolated mocked project;
the test server stopped its own tree. Test configs now bound Metro to one worker.
The live synthetic client's inspected coordination flags showed no held lock;
this fix is not claimed as the cause of every earlier loading problem.
Final APK rebuild remains pending after the remaining acceptance work.

## APK-04 / native call cap - 14 December 2026

Rebuilt c197b98 ARM64 preview in 1m37s (933 tasks, 25 executed). APK size
33,620,057 bytes, SHA256
5FAB03FAD6E3A8ED02200B4B47BCE3D04CE7E8B182C1E73D5AC8EF75689391FE;
Hermes bundle 5,272,460 bytes. Signature, 16KB ZIP alignment, non-debuggable /
test certificate / ARM64 / minSDK24 / package / permission checks pass. All
three known configured server credentials are absent. The previous C7BE911A
APK is retained in ignored cache; the new artifact has the same certificate.
Data-preserving install-r succeeds and approved driver Home/three portal tabs
restore with no Metro or credential entry. This removes the need for the
extra private driver window; no browser auth storage/token was read.

Actual native emulator/browser voice connected, with native Connected/Mute
controls observed. The test AVD alone was kept awake with its prior setting
saved; host microphone stayed off and both cameras are emulated. The first
helper missed incoming signaling because it checked before the cold invitation
was confirmed. Waiting for the actual request response and a bounded native
incoming snapshot corrects the helper; app deadlines were not extended.

The resulting call ends automatically 263 seconds after connected UI. Hosted
authoritative audit: accepted, two issued tickets, ended with reason limit,
270 seconds after acceptance; a caller end receipt also exists. This is observed
combined native/client/backend cutoff with the documented thirty-second cleanup
margin, not proof that only the worker acted. Final read-only check confirms no
active calls and all twelve retained synthetic fixture rooms absent. No clock
or stored deadline was moved. The phone itself was not used for this cap trial.

## CALL-07 connected-room blocking - 14 December 2026

Actual native emulator/Student2 browser room was accepted and both provider
identities connected with one issued ticket each. Existing authenticated chat
block returned HTTP 200. Backend status becomes revoked, reason eligibility,
twelve seconds after acceptance with no call-end operation. Both browser and
native show revocation; explicit unblock restores messaging while the prior
call remains revoked. No verification, role, ride or booking was changed.

This was a programmatic DOM event on the existing chat block/confirmation
controls underneath the call modal. It tests genuine user authentication,
SQL revocation, client refresh and provider cleanup; it does not prove that a
physical user can reach that background control during a call. The initial
native connected snapshot was not affirmative, so it is not counted as a
second UI-connected observation. Provider connected_at/two tickets and browser
Connected establish the accepted room; later native revocation is observed.
Final scoped cleanup/permission-state preparation is recorded with final checks.

## CALL-08 permission denial and true audio fallback - 14 December 2026

Actual API 37 test AVD, existing approved driver and Student2 browser:
microphone denial shows Permission needed, no native Connected/Mute and only
the caller's issued ticket. Camera denial likewise shows Permission needed
without native capture. OS preconditions were verified denied/user-fixed;
original grants and user-set/user-fixed flags were subsequently restored.
Host microphone remained off and the original stay-awake setting was restored.
Earlier permission retries with missing OS-control matches or regained grant
are excluded. The original camera fallback obtained two provider-connected
identities/tickets, but ended after 34 seconds before native connected UI was
confirmed; it is not a successful fallback acceptance result.

Code review confirmed fallback still subscribed remote video. Corrected with
selective audio subscriptions (including initial room snapshot, new publication,
new participant and reconnect), listener cleanup, voice layout and explicit
weak-video fallback. A connected switch stops its camera in place, retaining
the same room/admission rather than triggering provider departure cleanup.
Three focused policy/actual-hook tests pass, covering denied-camera admission
without camera, no replacement room/ticket, camera off, audio subscribed and
video unsubscribed. TypeScript/lint pass. First browser run 8/10 (two chat-load
timeouts); complete rerun with emulator closed passes 10/10 in 2.9 minutes.
No server authorization, call deadline, quota or automatic capture was changed.
Read-only cleanup before rebuilding: zero active calls, all 23 fixture rooms
absent. Monthly invitations 31/60: 50% review reached, below 80% pause; keep
further media trials limited to the outstanding fallback check.

Native driver seat acceptance and Student2 My trips Seat confirmed both pass
against the existing genuine synthetic fixture. No direct booking-state edit.
Final full client regression passes 103/103 in 54 seconds. All-ref credential
scan before this commit: 82 commits, zero leaks after existing exact reviewed
false-positive fingerprints. No new ignore rule or credential was added.

## APK-05 / JOURNEY-01 / FCM acceptance - 14 December 2026

Source 8ba5107 preview: successful 2m36s build, 933 tasks / 25 executed,
5,274,140-byte standalone bundle; APK 33,621,737 bytes, SHA256
574C5924177B29727AE4DA110C5FC15FACE2C2A645B34D2195DDC7ADC3F403AA.
Signature, test certificate, non-debuggable ARM64/API24 manifest, 16 KB alignment
and three known server-credential absence checks pass. Same-certificate install-r
passes, data retained and approved driver Home restores with Metro 8084 off.
Previous preview retained in ignored cache. Redmi still needs this update.

One final camera-denied trial obtains two issued tickets and both provider
connected_at values, then ends after 28 seconds, no explicit end operation.
Helper taps Continue with audio but does not observe native Connected before
the end: not a passed fallback and no root-cause claim. No further optional
calls: 32/60 monthly invitations after 50% review, below 80% pause. Final scoped
provider check: no active calls, all 24 fixture rooms absent.

Actual new-APK notification denial retains inbox and settings guidance; first
UI inspection was inconclusive during a transition, bounded retry succeeds.
Original notification grant/user-set/user-fixed flags restored in finally.
Native Enable alerts shows On, then Turn off alerts returns to Enable alerts;
no notification sent. Hosted active registrations zero afterward.

Existing genuine synthetic ride/booking, ordinary authenticated UI only:
driver accepts Student2; passenger My trips shows Seat confirmed. Native driver
starts with boarding confirmation; messaging pause text, no composer and no
call actions observed. Driver completes with safely-parked confirmation.
Student2 History shows Completed, saves 5 stars with synthetic-only comment
and creates Something else report explicitly stating no actual incident.
Read-only hosted audit confirms both statuses completed, one matching rating
and exact open synthetic report (first query unavailable, read-only retry
succeeds). Completed native conversation remains read-only, no call controls.
No timestamp/approval/seat/booking field was changed through an operator write.

Final aggregate inventory: 3 accounts, 2 profiles, 8 rides, 5 bookings, 14 private
objects / 281,091 bytes, database 18,970,291 bytes, no active calls/devices;
deletion disabled. All three original media/notification grants and UI flags
restored, stay-awake 1 verified, host mic off and driver Home open. Physical
phone network/routing/fallback and live new staff moderation remain separate.

Final credential scan at 13f925a: 84 commits across all refs, zero leaks using
existing exact reviewed fingerprints. Artifact SHA256 rechecked and unchanged.
Remote develop matches 13f925a, main remains 254408e; PR #1 remains draft with
updated source/validation/remaining acceptance. Only the owner's unrelated
setup-guide edit is excluded from these task commits. No reviewer sign-in/MFA
was observed in the prepared window; the live synthetic dismissal/summary check
is pending rather than passed. No password, authenticator code or token read.

## CALL-09 cleanup and permission ordering - 14 December, late session

Four new actual-hook/platform regressions fail before correction: delayed
denied-attempt cleanup stops a subsequent audio fallback; setup timeout leaves
pending capture/room alive until its promise returns; microphone/camera denial
settles while Android still owns the permission dialog. Fixed owned/idempotent
cleanup, previous audio-shutdown wait before admission, immediate setup-deadline
disconnect and late-track stop, guarded native audio activation, and the same
bounded foreground wait for denials as grants. No extra background capture,
deadline extension, automatic retry or server authorization change.

Seventeen focused media/permission cases and TypeScript/lint pass. All ten call
browser cases pass in 1.7 minutes with the emulator closed. Full client suite is
recorded below when complete. These regressions prove the specific defects;
they do not identify the cause of every earlier physical/emulator failure.

Existing ARM64 preview on API37 x86 AVD: native origin + zero-price + two-seat +
4.5-rating filters reach labelled filtered empty results. Initial helper order
looked above the viewport and was corrected; no product failure claimed. Actual
dark/light Home screenshots inspected for contrast, text, spacing and centered
icons; both selection states verified and original System restored. First ADB
pull copied a screenshot but its progress-on-stderr interrupted the helper;
corrected progress handling completes both modes. No private screen captured.
One fresh zero-contribution synthetic ride published natively for remaining
media testing; prior completed ride/feedback unchanged, new reference read-only.

Final full client suite passes 110/110 in 17.3 seconds after the denied-dialog
changes. Focused rerun 17/17, TypeScript/lint and call browser 10/10 pass. Phone
and emulator APK rebuilds follow; the existing distributed artifact is 8ba5107.

## APK-06 matching architectures - 14 December

e840fe0 ARM64 build passes in 1m41s, 933 tasks / 25 executed; bundle 5,274,792
bytes, APK 33,622,389 bytes, SHA256
A20AF1BDD6D7D7CF6622BBF0A428DD5F41F3640C42D63E7F43D1320811404969.
Signature/16KB alignment/non-debuggable API24/ARM64/package/permissions and three
known-server-key absence checks pass. Certificate equals prior preview; prior
APK retained in ignored cache. Native phone installation remains unconfirmed.
APK-only private-LAN transfer: HEAD200, private-path404, POST405 and actual
download SHA256 matches. No project directory or credentials served.

Separate x86_64 preview passes in 10m55s, 933 tasks / 55 executed, same bundle
size; 34,995,610-byte APK, SHA256
B44998225223F9EB5809704CE1E043AB1E61E6E9BF2CB400DFA46C554DE40B54.
Strict signature/alignment/known-key/permission checks pass. Added explicit ABI
selection to verifier, preserving default ARM64 and separate metadata. Positive
ARM64/x86 and deliberately wrong-ABI rejection pass. The root phone artifact is
unchanged; emulator-only copy is ignored cache. Native C++ cold compilation
continued while AVD was closed to free its 3.6 GB working set; no userdata wipe.
Matching-ABI install/media acceptance follows; compilation alone is not media QA.

Same-certificate install-r of e840fe0 x86_64 succeeds; package primaryCpuAbi is
x86_64, driver Home/Find/Offer restore with existing account data. A system-Java
warning interrupted the first signature check before install; explicitly using
the pinned Java17 resolves it. This validates native ABI/restoration, not media.

Driver status guidance: replaced obsolete "Ride publication is coming soon"
with the real Home entry point. Lint and the existing pending/rejected/approved
status browser test pass (1/1, 50.8 seconds total). No new test or layout/access
change for this copy edit. Source scan finds no remaining coming-soon or
not-implemented text in src/app. Rebuild latest phone/emulator bundles next.

## Final live integration and proactive audio choice

73eadf3 matching-ABI camera-denied trial passes: native Permission needed before
capture, explicit Continue with audio connects native and browser. Two issued
tickets, caller end, 31 seconds after acceptance. Original OS grants/flags and
screen state restored. This supersedes the earlier inconclusive AVD fallback;
physical-phone routing/quality remain distinct.

Cellular default transport was verified before network testing because modern
emulator Wi-Fi uses netsim; console profiles cover cellular/Ethernet only
([Android console](https://developer.android.com/studio/run/emulator-console)).
The named EDGE profile actually reports 473600 bits/s each direction on this
installation, not the documented older values. A numeric 128000 bits/s profile
with 80-400ms latency was calibrated and verified. Early helper failures stopped
before profile/quality observation even though native and provider connections
were confirmed; no app-establishment failure is inferred. A generated silent/
720p peer avoids the stalled fake-camera path and starts both UIs connected;
browser decodes 16 native frames at 180x320. Under verified 128 kbps the call ends
safely before the SDK poor-quality warning; no adaptive-quality/fallback or HD
target pass claimed. No recordings or real microphone/camera sources used.
First Wi-Fi restoration required a bounded follow-up for route validation;
final Wi-Fi/mobile data on, full speed/zero delay and screen1 verified.

Native outage: Wi-Fi/mobile data off, no default route verified. PC sends one
synthetic reconnect checkpoint; original observer expected send_message instead
of actual send_chat_message and times out. No resend. After restore, native
shows exactly one message and read-only database count is one. This is functional
missed-message recovery with follow-up, not a successful original observer run
or measured recovery/chat latency.

Actual existing reviewer/private MFA: exact synthetic Something else report
dismissed, campus summary read and small geographic groups suppressed. Hosted
audit confirms authorized reviewer, dated decision, moderation.dismiss audit,
unchanged target status and no warning/restriction. No new privilege assignment.

CALL-11 makes the existing explicit audio choice available before the SDK warns.
Actual component-render test fails before/pass after; ringing/voice/already-audio
remain excluded. Existing in-place media behavior reused, no deadline or server
gate relaxation. Full client111/111, TypeScript/lint and focused browser2/2 pass
(31.1 seconds); latest full call browser10/10 remains recorded. Rebuild follows.

## Final Android handoff - 15 December 2026 (Asia/Karachi)

CALL-11 source d4e03681c126af7f9cc9bcdbf2fe66b508e4e659 is pushed and matches
origin/develop. ARM64 build passes in 2m12s (933 tasks, 58 executed):
33,622,361 bytes, SHA256
4C51E8C95969CCBC19C48108E707B91FA09984C0DED578FE41B43C6D08B9D878.
Separate x86_64 build passes in 1m21s (933 tasks, 55 executed): 34,995,582
bytes, SHA256 E6AAE9C1DF9CB15D9803E9BB6065F0F4927594BF56CF73F0F97C1CD133F84D9B.
Both standalone bundles are 5,274,764 bytes and hash identically. Signature,
16KB ZIP alignment, non-debuggable/test certificate, requested single ABI,
package/API24/permissions and absence of three known server credentials pass.
Previous verified artifacts retained in ignored cache. Same-certificate
emulator install-r succeeds; native x86_64 and restored driver Home confirmed.
No current-phone installation or physical 16KB-page pass claimed.

One final proactive-audio network test stops BEFORE throttling: invitation200,
two tickets and both provider identities confirmed; call ends at 21 seconds
before native Connected UI is observed. It does not prove weak-network quality,
fallback success or a root cause. No repeated invitation/retry. Original Wi-Fi
and mobile data on, full-speed/zero-delay profile and screen1 restored; host
microphone off, no pending permission/network test state. Read-only cleanup
confirms zero active calls and all 29 rooms across both synthetic fixtures
absent. Fresh fixture remains open for owner testing; completed history and
moderation decision are retained. Monthly invitations37/60, 50% review reached,
below 48 discretionary pause. Stop further optional media trials.

Final pilot snapshot: 3 accounts, 2 profiles, 9 rides, 6 bookings, 14 objects /
281,091 bytes, database19,076,787 bytes, zero active push devices; deletion off.
Installed d4e0368 native UI still restores driver Home. Full-history Gitleaks
at source d4e0368 scans89 commits with zero leaks, existing reviewed fingerprints
only. Scanner was initially absent from PATH; the installed pinned executable
was used successfully. No key material appears in output or Git.

Latest source validation remains111/111 client, TypeScript/lint and2/2 focused
call browser; latest complete call browser10/10, backend294/294 and SQL races
38/38 remain recorded. No new backend/dependency change. Physical phone routing,
permissions/network/HD and repeated setup/delivery p95 remain unverified.

Google Android PKCE correction (15 December): real Supabase SDK generates S256
with native-adapter randomness/SHA-256 and a matching stored verifier; browser
crypto retention and unsupported-digest rejection pass. Focused9/9, full client
120/120, TypeScript and lint pass. Hosted Google provider and public gate enabled.
Beta.4 native build/physical Google acceptance remain pending at source commit.

Beta.4 artifact checks and emulator install/restored Home pass (code5). Physical
Google sign-in remains owner acceptance; no phone OAuth success is claimed.

17 December directory: reviewed-source/RLS/parent/idempotency/tamper4/4, national
staff DTO bounds1/1, TypeScript/lint pass. Hosted public audit matches285
universities/403 selectable locations, inactive entries hidden; privateRowsRead0.
Google Android sign-in accepted by owner confirmation; no new call/HD result.

Directory profile/staff browser regression12/12 passes (3.3m).

Signup campus: full client123/123, backend316/316, TypeScript/lint pass.
Configured browser initial10/11 (reload timeout); final signup/denial/prefill/
narrow/reload4/4 and unconfigured/narrow entry3/3 pass. Preferences are local
hints, never enrollment or role grants. Staff lease test now uses a fixed clock.

Email signup17 December: client126/126, backend319/319, TypeScript/lint, full
auth browser13/13 and focused email/narrow3/3 pass. Schema1035/history31 match.
Public readiness: confirmation required, university suffix set, email gate OFF.
Zero test emails/accounts created remotely. Actual mixed-provider race blocked
by unavailable Docker engine; SQL capacity/idempotency tests are not a live race.
SMTP/template and genuine inbox/code acceptance remain pending owner setup.

Beta.5/code6:4m48s build; signature/16KB alignment/ARM64/API24/standalone/
permissions/certificate/three known-server-key absence checks pass. Native -r
update preserves account, code6/Home confirmed; screenshot inspected. GitHub
public source,size and server digest match after reconciled empty-draft retry.
Local welcome/register routes200 with no unknown-module error after cold bundle.
Full public download verification did not complete; not counted as a pass.
Public range probe returns206 with1024 bytes; server digest/size/source match.

QA-FINAL-01: actual mixed-provider independent PostgreSQL races3/3 pass, with
blocking observed. Expanded recovery restores55 identical tables plus directory,
email admission/confirmation policy, RLS/campus/private denial, exact-retry and
seat invariants. Test-only stale markers reset between scenarios; no app fix or
hosted data access. Test-owned containers disposed. Earlier Docker blocker is
superseded; physical and sender acceptance remain pending private owner setup.

AUTH-AUDIT-22:131 unit tests pass; complete319 backend and updated email4 pass.
Browser12/14 initial; cold-start timeout and corrected null SDK payload expectation
are retained, final signup/recovery2/2 pass. Main-session isolation, no native
SecureStore writes, expired/mismatched code denial and cleanup pass. Type/lint
pass. Gitleaks110 commits clean. Six templates validated with no localhost/links/
external assets; only confirm/reset carry Token. No live settings/email changed.
Actual delivery and dashboard configuration remain manual acceptance.

Owner-approved activation22 December changed only the email signup switch and
recorded audit; public readback ON/confirmation required/suffix valid, no mail or
account creation. Beta.6/code7 built5m21s; artifact signature/alignment/standalone/
known-private-key absence/certificate match pass. Native launch check pending.
Local signup/reset routes200. Actual private inbox confirmation still pending.

Beta.6/code7 installs without uninstall and restores Home on preserved AVD;
screenshot inspected. Real delivery attempt remains unresolved: code form shown
but owner reports no mail, aggregate recent accounts/admissions/reservations0.
Existing-account question pending; not a passed SMTP/inbox acceptance test.

Live owner follow-up: signup address already registered; generic response did
not create a user or prove SMTP failure. Reset OTP mail now received privately.
Owner confirmation establishes delivery, not yet successful redemption/password
login. Those outcomes remain pending; no raw email/code/password collected.

Correction to live delivery report: owner clarifies the received reset email has
a URL, not a numeric OTP. SMTP mail receipt passes; Token template activation/
numeric delivery and password-reset completion are NOT passed. Full Reset OTP
HTML provided inline for private dashboard save and a new request. No other live
setting change authorized or performed. Duplicate-address signup is expected.


AUTH-RECOVERY-ACCEPT-22: owner saved the replacement Reset Password OTP template,
requested a NEW email and reports "done succeed" for numeric-code receipt,
password update and normal new-password sign-in to Home on the PC preview.
This is owner-reported live acceptance; no inbox/code/password was inspected or
collected. It supersedes the prior link-only-template blocker for this journey.
Fresh unused-address signup, old-password rejection and physical-phone OTP/reset
remain unverified. Existing synthetic unit/backend/browser/native evidence above
is unchanged; no source edits, rebuild or additional live settings changes.


BETA-06-FINAL-22: fresh full unit131/131 and backend320/320 pass; TypeScript/lint
exit0. Complete affected authentication browser14/14 passes in3.5m with60-second
per-test budget, superseding the earlier12/14 initial run. Synthetic cases cover
signup/confirmation, disabled admission, both Google entry paths/denials, campus
selection, unsolicited callback denial, restricted Home, password change, rejected
login, reload/offline logout and isolated recovery/wrong-code/password update.
No further source change or rebuild. Three known server keys are absent from the
checked33,776,464-byte beta.6 APK; signature/16KB alignment/ARM64/API24/permissions
pass. Full pre-release history scan113 commits/3.84MB has no findings. Secret
files/APKs/cache remain ignored. No new email, call or push test was sent.

Published academic beta.6 tag/source, public asset size and server digest match
the checked local APK. Independent complete public-download verification timed
out twice:27,734,080 bytes at120s and26,770,292 bytes at240s. No complete
downloaded-file checksum pass is inferred from the server digest. The checked
local APK remains available. Existing PR title/description now reflect the final
MVP and beta.6 evidence; draft/develop/main state is preserved.
Owner-confirmed live PC recovery includes a Google-origin account; it sets the
SathChalo password and does not change the Google password. Manual acceptance
limits remain in APK_BETA6_HANDOFF.md. PR remains draft; no production claim.


MAIN-HANDOFF-22: owner-authorized main promotion changes README and current
approval/acceptance documentation only. Reuse the recorded22 December131 unit,
320 backend and14 affected Auth browser passes plus TypeScript/lint/APK evidence;
app/migration/dependency source is unchanged. Check local Markdown/logo targets,
Git diff whitespace and staged credentials before commit/merge. Public GitHub
inspection shows main unprotected, no status contexts and one completed skipped
Supabase Preview check; this is not a CI test pass. Merge uses normal PR controls
and preserves the branch history. Open manual acceptance remains explicit.


QA-24-ARTIFACT: public beta.6 metadata/source/size/server digest still match.
Initial parallel range attempt retained2,097,152 complete public bytes but did
not finish. Reused only the validated first1,048,576-byte range as the prefix
of an independent download; native resume fetched32,727,888 bytes with HTTP206.
The complete33,776,464-byte public file hashes to
F937FF952F41BAC33A5BAE9D9BB3AC7F16F3FF6F027A044355375155468E9B8A,
matching the checked APK. Complete public-file acceptance now passes; earlier
incomplete transfers are superseded. No source or release asset changed.
Read-only schema1035/1035 and migration history31/31 pass; zero missing/changed/
extra contracts, zero DDL replay and no application rows read by schema audit.
Aggregate pilot:9 accounts,12 rides,7 bookings,14 evidence objects/281091 bytes,
database20985523 bytes; no active calls/push devices, calling/push enabled and
evidence deletion disabled. Budgets remain below50%; provider dashboards are
still separate. Full133-case authenticated browser suite remains in progress.


QA-24-PC-COMPLETE: full authenticated browser suite exercised133 cases with2
isolated workers and60-second per-test budget:127 passed/6 failed in27.4m.
An earlier serial diagnostic run was interrupted and is not counted as complete.
The full-run failures were test maintenance issues, with diagnostics preserved:

- Google denial still used a10-second callback assertion; the cold popup document
  alone took about6 seconds in the trace. Google success/denial assertions now
  wait at most30 seconds. Production deadlines, PKCE/domain checks, one exchange,
  rejected-provider denial and credential-storage assertions remain unchanged.
- Four dark-screen checks still expected rgb(12,28,24), predating the approved
  black/green canvas. They now assert rgb(7,14,12), matching the existing portal/
  entry goldens and darkColors.canvas. Layout/48px/readability guards remain.
- Staff recovery navigation reached the new get_my_verification_support POST,
  but the old staff mock allowed only GET. Added only that exact empty-argument
  read RPC with an empty support DTO; unknown-write/method checks remain strict.

Final targeted follow-up:13/13 pass in3.3m (Google success/denial from both entry
routes, all6 staff-access cases and the3 other dark-screen cases). Normalized
case-name comparison confirms all6 failed cases have passing follow-up evidence;
union of passing broad/focused cases is133 unique scenarios. This does NOT claim
a single clean133-case run. Driver dark screenshot visually inspected at320x640:
readable text, centered appearance control, contained layout and reachable footer.
TypeScript/lint rerun after final fixture edits exit0. Earlier131 unit/320 backend
results are retained without redundant replay because app/backend source matches
4008a3e. No dependency/migration/runtime/UI implementation changed; beta.6 remains
current and requires no rebuild.

Hosted anonymous probes pass56/56: verification13, chat10, calls17, push7, staff9.
Only fixed check/status values printed; no authenticated user, media room or push
message used/created. Schema1035/1035 and history31/31 are read-only matches; no
DDL, settings, role assignment or approval changed. Full public APK checksum
passes as recorded above. Android check exits0 with JDK17/ADB37/AVD available and
0 authorized devices. Its newly started ADB daemon was stopped only after again
confirming0 devices, restoring the initial state. No emulator/phone pass is added.

Owner said to continue PC checks and cannot test privately. Fresh unused-address
signup, actual inbox expiry/resend, prior-password rejection where applicable,
physical OTP/controls, HD/p95/weak-network and institutional/provider-dashboard
acceptance remain unverified. Existing live PC recovery and prior phone evidence
are not replaced by mocks. The preserved recovery log is dated17 December and
proves55 identical synthetic tables; documentation correction is not a new drill.

Fresh 28 December synthetic recovery passes with 65 identical table fingerprints,
RLS/private/cross-campus denial, exact retry and seat restoration. Its isolated
container was removed; no hosted data or Storage binary backup was involved.
