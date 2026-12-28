# SathChalo project status

PROMO-PACK-29: saved full/short post captions, the poster and seven high-resolution screenshots in marketing/sathchalo-launch, with an offline gallery and capture manifest. Screens show the actual current web UI with synthetic content; all1179×2556 PNGs and2160×2700 poster decode correctly, contain no EXIF and pass visual review. Capture has zero live Supabase requests or real messages/calls; app source/APK are unchanged. Local ZIP is in .cache/promo/SathChalo-Promotion-Pack.zip. Owner setup-guide edit is preserved.

POSTER-29: created the editable **Same route. Better together.** promotional poster in the existing Figma file, node118:228 on Review & Coverage. Saved version2438129746795111838. The 1080×1350 composition reuses approved branding, route vectors, fonts and tokens;21 text nodes/16 vectors/7 instances and zero image fills. Visual review and QR decoding from both the preview and2160×2700 PNG pass. See PROMOTION_POSTER.md for the link/export details. Ready for owner review; no application/backend change. Unrelated local setup-guide edit is preserved.

RELEASE-NAME-29: renamed the GitHub display title to **SathChalo 0.1.0 — Academic Release** at the owner's request. API readback verifies the name and unchanged tag, APK asset/digest, notes and release classification. The installed build remains 0.1.0-beta.14/code15 from source41abcac. This is a metadata/documentation task; no application rebuild or behavior change. Recorded through the normal develop/main documentation workflow; the owner's unrelated local setup-guide edit is preserved.

UX-28-PUBLISHED: application PR6 merged normally at `c10156fbbac244ac5b1fd92ebab56d059fcdd57e`. Academic beta.14/code 15 is public, build source `41abcac2b6408ee0ca9b2d70795542f6b250fb5d`,34,096,159bytes, SHA256 `04AA967E76F4A1805F90726B30CFFAF492A08C2410A1AC5161661E14D418ACB5`. Independent public download and GitHub asset digest match. README/current report/final handoff now reference beta.14. A Markdown-only normal PR records publication, followed by develop/main synchronization. All physical/private/institutional limits remain explicit; owner's unrelated local guide edit is preserved.

UX-28-FINAL-GATE: checked beta.14/code 15 from `41abcac2b6408ee0ca9b2d70795542f6b250fb5d`, SHA256 `04AA967E76F4A1805F90726B30CFFAF492A08C2410A1AC5161661E14D418ACB5`, 34,096,159bytes. Native acceptance on the exact replacement file passes; details in APK_BETA14_HANDOFF.md. Full190 units/backend398, configured170, public18 plus dev-only1, schema1188/history39,65-table recovery and credential scan pass. Five corrected map assertions pass with the documented Windows teardown limitation. Normal PR6 merge/publication follows; beta.13 is still the published download. Owner setup-guide edit remains untouched.

Last updated: 29 December 2026 (Asia/Karachi).

UX-28-GPS: actual emulator permission grants pass, but balanced one-shot positioning did not produce a GPS fix. Map previews now request High accuracy (one foreground sample, no watcher) and camera centering waits for map readiness. Fresh190 units, TypeScript and lint pass. Exact rebuild/native evidence follows.

UX-28-ACCURACY: native acceptance also found the SDK automatically opening an optional Google accuracy-settings dialog. The one-shot map preview now disables that extra dialog using the installed SDK option; foreground permission remains explicit and manual search/pins remain available. Fresh full190 units, TypeScript and lint pass. Replacement build/native acceptance follow.

UX-28-PERMISSION: native acceptance found that Android location consent closed the public map picker. The picker now survives only its own pending OS permission request; ordinary background dismissal and private GPS cleanup remain unchanged. Full190 units, TypeScript and lint pass. All five affected browser assertions pass; the finished runner needed its owned static server stopped during Windows teardown. Rebuilt native acceptance follows before merge/release.

UX-28-PC-COMPLETE: clean packaged configured170/170 passes in8.5m; clean packaged
public18/18 passes and separate development-only voice preview1/1 passes. The
preview correctly redirects in production; it is not a missing real-call page.
All19 public scenarios therefore have mode-appropriate passing evidence. Full
unit186/backend398, TypeScript/lint, updated65-table recovery, directory285/411,
history39/39 and push/OAuth authorization checks pass. Native ARM64 beta.14/code15
build remains in progress; no main merge or release claim yet. Source7450b09
contains the same runtime app as correctedecdfc11; current changes are tests/docs.

UX-28-PACKAGED-QA: full186 units, TypeScript/lint and4 packaged browser smoke
cases pass (Google PKCE/Home, private chat, protected deep links and map locate).
Read-only local static export removes development-compiler timing from assertions
and bounds server memory. Three server tests cover MIME/HEAD/read-only routes,
known dynamic templates, hidden-file/traversal protection. Explicit export reuse
checks runtime Git equality and synthetic mode. New full170 configured scenarios
follow. Hosted history39/39, push boundaries and Google sending OAuth pass with
zero push sends. APK build source remains correctedecdfc11; no runtime changes
for this QA helper. Draft PR6 is open, pending final checks; no merge yet.

UX-28-RENDER: corrected effect-driven state resets using account/selection-bound
state, preserving cancellation and stale-operation guards. Approximate map fixes
up to10km use wider zoom and an explicit approximate label; no precise-location
claim. Fresh TypeScript/lint,183 units and10 focused map/alert units pass. Full
backend398 passes. Exact public preference-label scanner false positive reviewed;
full history scan has no credential findings. The interrupted browser attempt
had four stale layout/copy expectations; assertions now open the real details
sheet/use current copy, and the complete170-case run is restarted. New standalone
build will use this corrected source, not the interrupted build output.

UX-28-PACKAGE: beta.14/code15 metadata and native Android project are synchronized.
Default activity channel and foreground-location explanation match the new flows.
Fresh full unit183/183 passes; full backend/configured-browser regression continues.
Updated recovery includes the campus supplement:65 identical tables and411 active
HEC-parent locations, retained RLS/tenant/private denial, exact retry and seats.
Standalone ARM64 build follows; beta.13 remains the checked public APK until this
new artifact passes. No new dependency, paid service or background-location scope.

UX-28-DIRECTORY: reviewed official supplement adds10 locations, eight selectable;
combined286/497 records and285/411 selectable. Baseline and conditional policies
are preserved. Acronym/city search uses public metadata and exact selection IDs.
Four isolated database,3 search unit and1 browser discovery cases pass. New
data-only import is applied in development, preserving profile/staff counts and
existing rows. No Auth setting/schema/grant change. Push-worker code35e67e9 is
deployed without setting/secret changes. New build and full regression follow.

UX-28-ALERTS: versioned audible private call/activity channels and high-priority
FCM user-visible hints are implemented; short call TTL and reauthorization remain.
Optional device-local weekly commute tips default OFF, separate from transactional
alerts, and cancel on logout/account switch. No campaign sender, targeting, private
payload or background media service. Five native alert units and13 sender/worker
cases pass; TypeScript passes. Push code deployment and new-APK/emulator checks
follow. Commute task5e36248 and UI taska6e89ca are pushed. No billing/Auth changes.

UX-28-ASSIST: Smart commute is an explicit session-only history shortcut. No
history RPC occurs until Analyze my completed trips is tapped. The deterministic
helper uses at most50 authorized trips, last90 days, completed status, duplicate
ride suppression, exact direction grouping and Pakistan half-hour departure
windows; at least2 repeats are required. Suggestions remain editable; no GPS,
external model, saved profiling or invented demand prediction. Existing matching
and fuel assistance remain. Six insight units and1 opt-in browser flow pass;
TypeScript passes. Card redesigna6e89ca is pushed; alert work follows.

UX-28-CARDS: conversation uses one compact trip card; reporting/blocking/details
move into a dismissible, scrolling bottom sheet. University support uses named
role/contact cards with separate email/dialer details. Password fields are
progressively disclosed and cleared on hide; account text aligns at readable15px.
Page headings20px, moderate shadows and icon surfaces improve hierarchy without
shrinking48px targets. Eight browser cases pass, including320px dark chat/support,
coordinator contact, password mutation validation and block/unblock. Screenshots
inspected; TypeScript passes. Map taskcafc839 is pushed. No authorization changed.

UX-28-MAPS: Home warms platform map code without background maps, tile downloads
or geocoding. Maps offer My location, reuse already-granted foreground permission,
center empty views on a fresh device fix and clear it on leaving/background/expiry.
Explicit locate asks permission; preview never publishes GPS or changes pickup.
Search selection and tapped-pin recenter remain linked. Focused map unit checks
and3 browser scenarios pass; TypeScript passes. Messaging/support, alerts and
reviewed directory additions follow before a new checked APK and normal merge.

FINAL-28-MAIN: reviewed application PR3 merged normally at 5a871b4b6133d11f7e16440696230d421d407e45.
Develop fast-forwarded and pushed. Academic beta.13/code14 is published with
sourcecdb850e and verified GitHub asset digest. Unauthenticated public download verified
34,049,351 bytes and exact recorded SHA256. README/release handoff finalized;
its Markdown-only normal PR promotes these publication records to main. All final PC checks are in
TEST_REPORT.md; phone testing is explicitly deferred. No paid/production setting
changed; owner setup-guide edit is preserved.

FINAL-28-GATE: fresh unit166/backend394, final TypeScript/lint, hosted1188/39,
17 staff and10 map/location anonymous boundaries pass. Public19 and configured167
browser scenarios all have passing evidence across initial17+corrected2 and
initial165+corrected2 runs respectively. Isolated two-actor routing and protected
cold-route tests retain authorization assertions. Fresh isolated recovery passes
65 identical tables, RLS/private/tenant denial, exact retry and seat restoration;
its container was disposed. Full history scan has no findings. APK runtime source
still equals cdb850e. FINAL_HANDOFF.md and current reports are reviewed. Main merge
and academic beta.13 publication are next; phone tests remain explicitly deferred.
Unrelated owner setup-guide edit remains excluded; no live settings changed.

FINAL-28-GUIDES: operations/setup/demo now describe beta.13,39 migrations,1188
contracts, actual pilot aggregates, integrated maps and expanded scoped staff
flow. Older checkpoints are explicitly historical. Owner phone deferral and
private/physical acceptance limitations remain visible. Authenticated PC suite
continues; no application/provider setting or owner guide edit changed.

FINAL-28-PC: owner explicitly authorizes full app promotion to main and academic
closeout, with phone testing skipped for now. Fresh unit166/166, backend394/394,
TypeScript/lint, hosted1188/1188 contracts and39/39 history pass. Pilot aggregates
remain below50%;17 anonymous staff boundaries pass. Public-browser19 scenarios
have passing evidence across initial17/19 and corrected2/2. Test harness now
routes authenticated staff operations only to the configured suite, honors the
approved14px auth style, allows cold route compilation and holds fonts by actual
resource type instead of a brittle URL glob. App behavior/timeouts are unchanged.
Full167-case authenticated PC regression is running; final app merge and checked
beta.13 academic prerelease follow its review. Private inbox/MFA acceptance cannot
be substituted by fixtures. Existing owner guide edit remains excluded.

UI-27-GITHUB-FINAL: README-only PR4 is merged on main atb2feae3298ccd693c64c01496f800f6aac676e5d.
Remote README content matches the finalized Forward-logo README; a fresh local
first-parent diff verifies exactly README.md changed. Local main is fast-forwarded;
app code remains develop, PR3 remains draft. No app merge or public APK upload.
Checked beta.13/code14/sourcecdb850e has signature/permission/credential checks and
native retained-session/profile/support acceptance. Fresh11 browser/3 targeted
unit/TypeScript/lint checks pass; prior full166/394 evidence remains separately
labelled. README links to develop documentation so default-page links work.
All requested sizing, logo and README work is complete; physical/private launch
acceptance remains in ACCEPTANCE.md. Owner setup-guide edit remains untouched.

UI-27-MEDIUM-FINAL: checked beta.13/code 14 completes medium component sizing
and consistent Forward branding. Source cdb850e5adcde6c0e0e82f45a8c85ef308f8dc90;34,049,351 bytes;
SHA256 21533E97A45ED8F0C2444068E820EC58C60D7A8AD6F0DE46A3B86BB4D2338328. Build 5m 57s; signature/16KB/standalone/
permissions / 4 known server-key exclusions and same academic certificate pass.
Native install-r confirms code 14 and retains driver Home, own Ratings/no staff
controls and university-support navigation. Fresh TypeScript/lint, 3 targeted unit
and 11 browser cases pass; earlier 166/394 full suites remain prior evidence.
README is finalized with the new logo and explicit develop documentation links;
owner approved its separate publication to main, which follows this handoff.
No app merge, backend/Auth/SMTP/billing change or public APK upload. Private
physical/institutional acceptance remains explicit. Owner guide edit preserved.

UI-27-MEDIUM-PACKAGE: beta.13/code14 prepared after TypeScript/lint, three
targeted unit and11 browser checks pass, including startup/welcome/favicon and
medium mobile layouts. Source91f7f79 and README4e1d02a are pushed. The owner
explicitly approved publishing only README to main; app changes remain develop.
Standalone build and native checks are next; beta.12 remains the latest checked
APK until the new artifact passes.

UI-27-README: concise project README now uses the approved Forward mark, clearly
separates checked local builds from the older public APK, and explains actual
student/staff flow, free scope, setup and acceptance. Local documentation links
and logo reference pass. Main publication remains subject to the pending README-
only branch choice; app source stays on develop.

UI-27-MEDIUM: owner-requested sizing refinement is implemented. Display/title/
heading now32/24/18px; body15, labels15, captions13 and auth placeholders14 stay
readable. Buttons48px, fields50px, smaller card gaps/padding,50px selectors and
48px navigation targets reduce bulk without disabling scaling or scrolling.
Inbox/notification/staff recovery rows use medium surfaces; video stage and
caller identity remain prominent. Approved Forward logo appears in shared headers
(including chat), call header and proportional240px startup. Native launcher and
favicon were already correct and remain unchanged. Six narrow/light/dark/browser
cases, three call/layout unit cases, TypeScript and lint pass; screenshots checked.
README branding/finalization and beta.13 rebuild follow. No Auth/backend change;
owner's setup-guide edit remains excluded. GitHub default README-only publication
is awaiting the owner's branch clarification; no app merge is authorized here.

UI-27-FINAL: checked beta.12/code 13 completes the requested mobile polish.
Source b6a6726db72844a65f9e674e8560842794d84402;34,049,207-byte APK; SHA256
66FAA196A12F865DCECE7450F6D71149FDC5C8CB1426C4BAE9230EC430F0D4BB.
Build 12m 16s; signature / 16 KB/standalone/permissions / 4 known server-key exclusions
and same academic certificate pass. Native install-r retains driver Home, verifies
code 13, loads own Ratings without staff controls, opens university support and
returns Home. Full unit 166 / backend 394, TypeScript/lint and 34 current browser
scenarios pass across corrected runs; final 14/14 passes. Four source commits pass
secret scanning. Adaptive video, dark calls, modest auth placeholders, optional
motion, private foreground alerts and free deterministic commute/fuel assistance
are complete. See [APK handoff](APK_BETA12_HANDOFF.md) for installation and testing limits.
Fresh physical video-fit/HD/network/moving-GPS and private institutional acceptance
remain manual. No backend/Auth/SMTP/billing change, main merge or public upload.
Owner setup-guide edit is preserved; draft PR3 stays review only.



UI-27-PACKAGE: beta.12/code13 metadata prepared after final source regression.
Source tasks b9dd85f/692c674/3dd5044 are pushed. Build, certificate/permission/
secret exclusions and native installation are next; latest checked APK remains
beta.11 until those complete. Main and public release are unchanged.

UI-27-ASSIST: useful free commute assistance is complete. Result-only summaries
show actual count/lowest contribution, with server recommendation order, earliest
departure and contribution sorting. Match cards show two concise reasons; detailed
weights remain on demand. Fuel assistance reuses only fresh exact account/path/
driver-mode route cache when all stops have pins, without another API request.
Manual inputs/price/contribution remain editable; route changes clear assumptions.
This extends deterministic AI-01/AI-04, not a trained model or paid AI service.
Final unit166/backend394, TypeScript/lint and14 targeted UI scenarios pass(4.2m).
Together with20 passing earlier cases,34 unique current browser scenarios pass;
all four initial failures are covered by corrected tests/recheck. Includes OTP
signup/recovery, light/dark320px fields, video DOM fit, call retry, banner privacy,
shared driver route, manual/mapped fuel, match sorting/fallback/revocation.
Windows component/module basename collision was fixed before final checks.
Source-only work is ready for beta.12 packaging; no live setting/data change.

UI-27-ALERTS: foreground activity banners are implemented and validated. Generic
message/booking alerts reuse the single private owner feed and authorized inbox;
no message body, identity evidence or raw push payload appears. Exact-revision
acknowledgment opens freshly authorized content. Silent login/resume baseline,
deduplication, bounded queue,6s dismissal and background/account/revocation cleanup
are covered. Private forms, current chat and call overlay suppress banners.
Existing incoming-call consent popup and opt-in background FCM remain unchanged.
Three corrected banner browser cases pass; prior chat/notification/call regression
run20 passed, with one call timeout under recheck. Three initial new cases used
an incorrect Home selector; corrected without changing the app. Full unit166 and
backend394 pass; TypeScript/lint pass. The call component unit fixture now mocks
its new motion wrapper. Next: finish commute UI validation and package beta.12.

UI-27-CALL: adaptive camera frames replace the fixed video height on Android/web,
with proportional contained self-preview and attachment-local web cleanup. Calls
use deep green/black surfaces, centered identity and reduced-motion-aware ringing.
Sign-in/email signup have muted14px placeholders beneath15px labels, retaining
52px fields. TypeScript/lint, two geometry unit cases and12 browser cases pass
(including ten call consent/cleanup regressions). Physical two-device video-fit
acceptance is still manual; this does not establish HD/performance. Next: private
foreground alerts and deterministic commute assistance, then checked APK.
Owner setup-guide edit remains excluded. No backend/Auth configuration changed.

STAFF-26-FINAL: checked local beta.11/code12 completed and ready for owner review.
Source6c7d23f488c93604ca474368984bb265602c6d83,34,030,715-byte APK/SHA256
DFEDF1B4D39B7737908DE318AE77D7D339B282F7D6A3AE442E933125A178CB53.
Build12m49s/933 tasks/45 executed passes; signature/16KB/standalone/permissions/
four known server-key exclusions pass, same academic test certificate. Native
install-r retains driver Home, verifies code12, loads real own-profile RPC with
no staff controls, opens Requests support and returns Home. One cold4,085ms
sample is not p95. First metadata shell quote failure was stopped/corrected;
only task AVD paused during low-memory optimization, then reopened with data.

Role escalation, scoped portals, member/driver/rating profiles, team controls,
contact and read-only self-profile complete. Backend394/unit159, seven real SQL
races,29 unique corrected browser cases plus final coverage2/2, TypeScript/lint/
Deno and hosted1188 contracts/39 history/20 flags/17 boundaries pass. Four staff
bundles and four migrations deployed to development; no existing staff assignment,
Auth/SMTP/billing or service-secret setting changed. Fresh private staff MFA/
reviewer/coordinator/admin acceptance and broader physical/network/GPS/media
acceptance remain manual. No production-readiness claim.

Incremental source commits873b768/6e51645/8cc0622/f8278ca/bff2a22 and package
6c7d23f are pushed to develop. README, role matrix, setup guides, decisions,
acceptance and artifact handoff updated. Main/public beta.6 unchanged; draft PR3
is review only, with no merge/tag/upload. Earlier APKs and owner's separate
SUPABASE_VERIFICATION_SETUP.md edit preserved. Task AVD5556 remains on Home.


STAFF-26-CLIENT: separate university coverage/member/team portals and reusable
rating/vehicle/trip insights implemented. Current server capabilities gate actions;
coordinator UI offers reviewers only, admin sees cross-university pending gaps.
Consent/explicit reason/confirmation and uncertain-operation reconciliation added.
Private operational data clears inline on blur/background/one-minute lease and
resumes the selected member; identity previews retain30s. Requests links directly
to published reviewer/coordinator/platform contacts. Own ride profile is read-only;
revoked drivers get an actual contact action instead of a dead reapply action.
Full backend394/unit159, seven SQL races,29 unique corrected browser scenarios,
final coverage2/2, TypeScript/lint/Deno and hosted1188/history39/boundaries pass.
README and role matrix/workflow updated. Latest checked APK is still beta.10;
new client commit/package/build follow. f8278ca count fix is pushed. Owner setup
edit excluded; no merge/public upload or real staff-role change authorized here.


STAFF-26-COUNTS: coverage totals now match reviewable profile/driver/vehicle
state; restricting a pending applicant hides it from queue counts and restoration
resumes it. Four development migrations applied once, four staff bundles deployed.
Fresh1188/1188 schema contracts and39/39 history match,20 metadata flags and
14 anonymous RPC/3 Edge boundaries pass. No real staff assignment, Auth/SMTP,
billing or secret setting change. Final full backend394/394 and unit159/159 pass;
seven independent staff SQL races passed before the count-only refinement, whose
19 targeted guards and full suite pass. New UI8 cases pass; initial26-case browser
run25 passed/one cold30s navigation timeout. Four follow-up checks all pass,
covering that failure plus account/driver/contact flow. Final coordinator/global
coverage2/2 passes after cross-university alerts. TypeScript/lint/Deno pass.
Client handoff/build remains in progress; installed beta.10 is unchanged.


STAFF-26-HARDENING: full backend393/393, full unit159/159, lint and seven
independent PostgreSQL staff races pass. Includes fallback waiting on a reviewer
appointment (denied), fallback decision preceding appointment (serialized), and
member restriction preceding seat acceptance (denied without seat loss). Restore
capability now matches the original restricting actor/admin policy; latest guard
SQL9/9 passes. Fixed operations/check/history/deployment tooling prepared; all
three new migrations still local. New staff UI8/8 scenarios have passing evidence
so far, prior staff regression continues; an initial cold-route30s test timeout
needs a bounded follow-up. No real accounts/assignments or live Auth settings
changed. Roles873b768 and operations6e51645 are pushed. UI/build next.


STAFF-26-OPERATIONS-BACKEND: scoped roster/member profile, real rating histogram
and anonymous feedback, driver/vehicle status and trip counts implemented locally.
Reasoned account restriction/restoration and driver revocation/reapplication use
actor-bound receipts; no delete or automatic reapproval. Coordinators manage
reviewer assignments only in their own campuses, not peer/higher roles; global
admins manage reviewer/coordinator assignments. Published contacts now include
coordinator/platform fallback and own staff notices. Reports/appeals and analytics
extend to scoped coordinators/admins; sensitive identity access remains case-bound
fallback only. Own read-only trip profiles expose no staff control. Thirty-one targeted
operations/endpoint/previous workflow checks pass; TypeScript passes after official
route declaration regeneration. UI work is uncommitted and under validation.
Two new migrations are local only. First fallback slice873b768 is pushed.


STAFF-26-FALLBACK: owner-approved role expansion is in progress. First backend
slice adds active-assignment, campus-bound reviewer/coordinator/admin escalation
for both student and driver queues, document access and final decisions. No
silent staff grant or automatic student approval. Existing evidence/manual checks,
MFA, expiry, self-review and idempotency stay mandatory. Availability excludes
expired/revoked/banned/deleted accounts and handles applicant-role conflicts.
Staff-assignment lock serializes fallback absence checks. Coverage RPC/Edge/client
contracts add university/campus gaps, queue counts and server capabilities.
Nine SQL cases plus eleven Edge cases pass; typecheck passes. Migration
is local only, not yet deployed. Portal, staff/member controls and contacts next.
Owner verification-guide edit remains excluded; previous beta.10 unchanged.


MAP-26-SHARED-FINAL: checked local beta.10/code11 is ready for owner review.
Source ade2c8eba327a99092390f2c21587743e978bb27; APK 33,987,303 bytes;
SHA256 F011049FD7C1E56F9E729C8776E72B732F4A0D30966776DADA8ED81DEE853113.
Build succeeds in 6m21s (933 tasks/45 executed), signature/16KB/standalone/
package/permissions/four known server-key exclusion checks pass. Same beta.6
academic test certificate. Data-preserving task AVD install retains driver Home;
code11 and launch verified. Actual native public Lahore/Kasur search, road
geometry/estimate and absence of passenger route controls pass. No publication,
booking or new account. Initial native harness sent Back after search already
closed its keyboard; corrected harness passes. Returned Home.

Fastest recommendation, muted alternatives and driver-only planning controls are
implemented. Started trips share a private canonical ORS route/revision, with
current-driver CAS changes, scope/lock rechecks, quotas, initializer deduplication
and purge. Public pins alone go to directions; current consented foreground
locations derive approximate progress. No traffic ETA/background navigation.
Full unit155/backend372/browser35, TypeScript/lint/Deno, two actual SQL races,
hosted1156 contracts/35 migration versions and anonymous boundaries pass.
Implementation/package commits 305dc79, e0953e4, 991fdad and ade2c8e are pushed.
Four-commit redacted secret scan passes. Source/app configuration is unchanged
after packaging. README, map setup, decisions, acceptance and beta.10 handoff
are updated. Draft PR3 remains develop-to-main; no tag/public APK upload/merge.

Two private browser windows remain at Welcome awaiting owner sign-in. Actual
two-account live route synchronization and native active-trip/moving two-phone
GPS, permissions/resume/coverage/weak-network acceptance remain open, distinct
from passing browser fixtures. No credentials requested in chat; no approval
bypass, new billing/Auth/SMTP/staff change. Older APKs and the owner's separate
verification-guide edit are preserved. Preview: http://localhost:8083.


MAP-26-SHARED-CLIENT: active-trip live map opens for current confirmed parties,
uses one server route/revision and driver-only alternative controls. Fresh leased
driver GPS derives approximate remaining distance/time and muted completed-road
segments; background/denial clears private markers. A/B/stop labels, participant
labels, follow/self camera and route casing/muted alternatives added. Terminal
trip closes active map; old per-person route controls remain pre-trip only.
Full browser35/35 passes, including two-view synchronization, no passenger route
control, initialization reuse, start/complete flow, old calendars/booking/GPS.
Full unit155/backend372, Deno and two real SQL races pass. Hosted1156 contracts,
35/35 history,20 metadata flags/10 anonymous RPC denials and Edge denial pass.
Backend e0953e4 and first UI305dc79 pushed. Client/package/native acceptance next;
two live private-account windows are being prepared. No new billing/Auth changes.

MAP-26-SHARED-BACKEND: canonical started-trip route snapshot implemented and
deployed to development. Shared default follows the published driver choice
(fastest by default); only current driver may change it with revision checks.
One45s initializer lease deduplicates provider work. Read/commit/select recheck
confirmed booking, campus, current student/driver/vehicle status and active trip;
completion/revocation/expiry purge route/jobs. Geometry uses only published public
waypoints, never private GPS. ORS server key/quotas reused; no MapTiler sharing.
Full backend372/372, unit155/155, six Edge handler checks/Deno and two real
PostgreSQL initialization/completion races pass. Deployed1156/1156 contracts,
20 metadata flags/10 anonymous RPC denials and Edge anonymous denial pass.
Migration35 bookkeeping/readback is being finalized. No Auth/billing/staff change.
Client live-map integration and full browser/native acceptance are in progress;
installed beta.9 is unchanged. Owner verification-guide edit excluded.

MAP-26-DRIVER-UI: owner requested default recommended route, pale alternatives,
driver-only route control and synchronized started-trip mapping. First slice
removes fastest/shortest buttons from search and passenger previews; driver offer
uses a compact Route options sheet. Recommended starts as fastest, alternative
is muted; main line gains casing/contrast. Four corrected browser cases pass,
including no passenger route controls and driver selection/publish. Typecheck
passes. Shared snapshot/schema/Edge/client work is in progress, not yet deployed.
Local SQL/location regression21/21 and Edge handler6/6/Deno pass so far. Current
installed APK remains beta.9; owner guide edit stays excluded.

UI-26-FINAL: modern date selection is checked in local beta.9/code10. Source
f8bc92a0249be10dba6e4e39a502ecddb3e471d0;33965099-byte APK/SHA256
EE12DA033BE3699AEE2976C66F3A85FF4B06FD16E7B5AD0EFD9ABF04D8E5EC08.
Build8m18s/933tasks/45executed passes. Signature/alignment/standalone/package/
version/permissions/four known server-key absence checks pass; same beta.6 cert.
Preserved AVD install-r/code10/driver Home and actual next-month selection,
confirmation and hardware Back cancellation pass. Dark calendar inspected;
returned Home without searching/publishing. One cold launch2349ms, not p95.
Full unit151/151,13 relevant browser cases and final six calendar cases pass;
TypeScript/lint pass. No new dependency/native module, permission, backend/Auth/
role/SMTP/billing setting. Date formats, server validation and90-day staff bound
retained. Preview8083 refreshed; root/rides200 after build pressure cleared. AVD
and preview remain open for review. Updated draft PR3 retained; main/public beta.6
unchanged. beta.8 preserved; latest local artifact is beta.9. Phone GPS/permissions
remain earlier project acceptance items. Owner guide edit excluded/untouched.

UI-26-APK: calendar implementation cd27936 and package f8bc92a are pushed.
beta.9/code10 standalone build succeeds8m18s,933tasks/45executed, exit0.
Checked33965099-byte APK/SHA256
EE12DA033BE3699AEE2976C66F3A85FF4B06FD16E7B5AD0EFD9ABF04D8E5EC08.
Signature/alignment/manifest/non-debuggable bundle/four known server-key absence
checks pass, same beta.6 test certificate. Actual native calendar selection and
hardware-Back check are in progress. Preview was restarted with current source;
initial warm requests timed out under concurrent build pressure, retrying after
build. Closed only the verified task AVD/preview during heavy optimization and
reopened with preserved userdata/Hardware GPU. beta.8 not overwritten. No server
or Auth configuration change; owner guide edit remains excluded.

UI-26-CALENDAR: shared modern date selector implemented for ride search/posting,
licence expiry, reviewer validity and staff assignment expiry. Month/year jumps,
today/selected styling, confirm/cancel, typed fallback, full date labels and48dp
targets; narrow view uses a list with fixed month navigation. Uses existing
light/dark palette and Pakistan civil dates, Gregorian leap rules, current future
bounds and90-day staff window. No dependency/native module, backend/Auth/role/
credential/settings change. TypeScript/lint, unit151/151,13 relevant browser
regressions and final focused calendar checks pass. Corrected the dark test's
preference key and kept month navigation visible while narrow dates scroll.
Preparing beta.9/code10; beta.8 remains available. No new APK claim until checked.
Owner verification-guide edit stays excluded.

MAP-26-FINAL: integrated maps are checked and packaged in local beta.8/code9.
Source07a950d; artifact33953079 bytes/SHA256
B9D6A999F2207538459F0AE1A318672CA65B910D19703378032C8AE8C6EAC9FE.
Build6m43s/933tasks/45executed passes. Signature/alignment/manifest/standalone/
four known server-key absence/certificate checks pass. Actual restricted native
MapTiler and server-only HeiGIT requests pass; real approved-session PC workflow
passes forward/pins/two roads/option reuse/reverse/recalculation. Native preserved
AVD5556 passes install/version/Home, suggestions, automatic roads and shortest;
dark real map/route inspected and returned Home. Initial native automation
locator/entry attempt failed; corrected helper passes without source changes.
No ride or booking published, no vehicle chosen, no account/role/Auth/SMTP/billing
change. Hosted schema1122/history34 match; unit146/backend350/full ride27 plus
four focused checks and two actual PostgreSQL quota races pass. Web export passes.
Localhost8083 and the owner's approved-session browser remain open; the emulator
is on Home. Draft PR3/develop is retained for review; main/public beta.6 unchanged.
Remaining: physical moving-phone/two-device GPS, native permission UX and pilot
coverage/quotas. Pelias misses some full campus names: map selection is available.
No live traffic/background tracking or blanket production-ready claim. Preserve
owner's SUPABASE_VERIFICATION_SETUP.md edit. See APK_BETA8_HANDOFF.md/LIVE_MAPS.md.

MAP-26-ACCEPTANCE: approved-session live PC workflow passes: forward places,
automatic fastest/shortest roads, no extra request for preference switch, map
reverse naming fills the field and changed pin recalculates both routes. Returned
Home; no publication/account/booking change. Initial full university-name query
had no Pelias match; confirmed using public Anarkali/Lahore instead. Geocoder
coverage is not a complete campus directory; map selection remains available.
Checked beta.8/code9 artifact33953079 bytes, SHA256
B9D6A999F2207538459F0AE1A318672CA65B910D19703378032C8AE8C6EAC9FE.
Four known server-key absence/signature/alignment/manifest checks pass; same beta.6
certificate. Preserved task AVD is now console-identified as emulator-5556; install-r
and installed code9/driver Home pass. Warm launch1092ms is one observation.
Native selector interactive check is active. Phone GPS remains manual.

MAP-26-BUILD: standalone ARM64 beta.8/code9 build succeeds in6m43s,
933 tasks/45 executed/888 up-to-date, exit0. Source07a950d. APK verification is
running; no accepted artifact claim yet. Native restricted MapTiler public-place
smoke also passes (forward5, exact reverse, fastest102 points/4.677km/917.711s;
shortest120/3.896km/1062.313s). PC gateway preflight204/exact localhost origin
passes. Restarted only the unresponsive task AVD with preserved userdata and
Hardware GPU; emulator acceptance is next. Only verified task-AVD processes were stopped; no userdata wipe.

MAP-26-PROVIDER-LIVE: current ORS/HeiGIT host correction verified with actual
free-plan requests. The former documented host returned410; official migration
notice confirmed new api.heigit.org/pelias/v1 and/openrouteservice/v2 paths.
Four public-Lahore service-key checks pass: forward2 results, exact-pin reverse,
fastest61 road points/4.2265km/359.8s; shortest60/3.8787km/579.3s. No user GPS,
session or booking data sent. Eight handler tests/Deno pass after correction.
Corrected gateway redeployment/anonymous denial pass; app-session web acceptance still needs
private approved sign-in. Web production export passes. History readback34/34
matches after guarded bookkeeping; no DDL replay or user-data change.

MAP-26-PACKAGING: client ae3830c and backend724bc2b are pushed to develop.
Full27-case ride run and four focused timing checks pass; tested stale reverse
response suppression and no deferred search after background. Preparing
beta.8/code9, extending the bundled-key absence check to the server-only ORS key.
Normal migration-repair connection failed; after another1122/1122 schema audit,
used a reviewed guarded bookkeeping SQL through the functioning CLI query API
to record only20261225000300, without replaying DDL. Readback34/34 matches.
New APK is not yet accepted; see APK_BETA8_HANDOFF.md. Owner guide untouched.

MAP-25-INTEGRATED-CLIENT: two-way place fields now replace the disconnected
search/pin controls in offer, discovery, preferences and filters. Map taps keep
exact coordinates and reverse-name them; text edits invalidate prior pins.
Automatic650ms driving comparison renders both routes, fits all road geometry
and caches option/step changes. Mapped discovery intersects authorized public
endpoints/pickups; no eligibility or campus check is bypassed. Private live-GPS
routing still requires an explicit button. Retired the unused old picker.
Validated: TypeScript/lint, full unit146/146, backend350/350, Deno gateway check,
two actual isolated PostgreSQL quota races, and corrected full ride browser
run27/27 (including new automatic comparison and spatial matching). Four focused
follow-ups pass, including stale reverse replies and background-before-debounce. Initial
23/25 failures were cold Metro compilation and a duplicate-name test fixture;
both pass in the corrected run. Backend724bc2b is pushed. Live web provider
acceptance and updated Android APK/device checks are next. Owner ORS free-plan
confirmation received and only the server key uploaded; no client secret.

MAP-25-INTEGRATED-BACKEND: added an online-authenticated, current-student-only
openrouteservice gateway and serialized provider budgets; no provider keys in
client code, no lookup/coordinate logs or stored history. Native daily routing
cap40 supports paired comparison; original5000/month aggregate remains. Local
full backend350/350 and unit146/146 pass; TypeScript/lint pass. Applied only
20261225000300 to the authorized development project. Read-only schema1122/1122
matches;15 hosted metadata flags and seven anonymous RPC denials pass. Auth,
SMTP, staff roles and billing untouched. Deno type-check and gateway deployment pass, including anonymous Edge denial.
Owner confirmed ORS Standard free/no billing; configured only its server key.
Two actual PostgreSQL17 quota races pass with independent connections and
observed locks; disposed the test-owned container. History bookkeeping and
live web provider acceptance are being finalized. Integrated selector/client browser QA remains active;
first run23/25 (one cold-bundle timeout, one shared-name fixture defect), corrected
fixture and a27-case run are in progress. No beta.8 APK or final-acceptance claim.
Owner verification-guide edit remains excluded.

MAP-25-REVIEW: opened draft PR #3 from develop into main after the checked
local beta.7 handoff: https://github.com/Hassaan-Ahmad906/SathChalo/pull/3 .
No merge, release/tag or public APK upload. Incremental source/build/docs commits
are pushed. Final local APK hash rechecked and matches the handoff. Preview8083
is running on final source; emulator is back on signed-in Home using Hardware
GPU. Keep phone/GPS/route acceptance and the existing SVG-chain advisories
visible. Owner's unrelated verification-guide edit remains unstaged/untouched.

MAP-25-APK-FINAL: local beta.7/code8 is checked and ready for academic review.
Source cdc49febd908ff178aee1678975264394a9b6734;33,938,099-byte ARM64 APK,
SHA256 D6DA2B5461AB152B6A2D9F38E747B905279AA7D93795D4B49E3FDE5E11BD2472.
Cold Gradle build36m56s/901 executed, final incremental3m43s/25 executed,933
tasks each. Final build exits0. Signature/16KB alignment/standalone5,417,876-byte
bundle/non-debuggable/API24/package/ABI and three known server-key absence pass.
Certificate matches beta.6; foreground location present, background/location
service/storage-read permissions absent. Parser adjusted for apksigner V2 prefix.
Data-preserving AVD update confirms code8/Home; cold launch5010ms, not p95.
Native map roads and readable labels inspected with Hardware GPU. SwiftShader
showed blue text blocks; same APK renders correctly with Intel host graphics.
No app workaround or AVD data wipe. No ride, booking, call or GPS sample created
by native review; the empty offer form is discarded on returning Home.
Final hosted13 metadata flags/six anonymous denials include an ACTUALLY successful
minute expiry job. Schema1093/history33 match; pilot aggregate below thresholds.
Localhost8083 restored/final source returns200 without unknown-module errors.
Build/source and all logical tasks pushed to develop; finalize docs/draft PR.
GitHub public release remains beta.6; beta.7 is LOCAL, no merge/publication yet.
Physical moving-phone/two-device GPS and native permission/road-route coverage
remain manual; foreground-only behavior and free limits are in LIVE_MAPS.md.
Preserve the owner's SUPABASE_VERIFICATION_SETUP.md edit.

MAP-25-COPY: final UI review keeps provider-allowance implementation details
out of user errors and makes route credits a fixed safe link with a48px target.
TypeScript/lint and eight route/location client tests pass. Include in the
final incremental APK build; no backend or permission change.

MAP-25-ROUTE-EDGE: final review found the common case where the first pickup
shares the public start pin. Deduplicate adjacent equal stops before the direct
provider request and reject an all-identical route locally. Four route unit
tests pass, including one provider request for a duplicated first stop and zero
requests for identical endpoints. Include this correction in the final beta.7
build/source record; no database/auth/permission change.

MAP-25-PACKAGE-PREP: implementation834d02f is pushed. Preparing beta.7/code8
for the new native foreground-location module. Package/app/lock versions agree;
build/manifest/signature/launch are not yet accepted. See APK_BETA7_HANDOFF.md.
Do not overwrite the existing beta.6 artifact or claim a published release.

MAP-25-INTEGRATION: inline discovery/detail/posting maps, map/list, optional
public route endpoints, direct shortest/fastest directions and confirmed-trip
foreground GPS implemented. Private latest-point leases, current campus/approval/
booking/block checks, session-bound stop,60s expiry/minute purge,40,000 monthly
updates. No GPS in public maps/Realtime payloads. Live modal survives parent
refresh/permission UI without relaxing detail guards; background access blocked.
Applied development migrations20261225000100/20261225000200 and expiry job only;
Auth/SMTP/billing/roles unchanged. Hosted12 metadata flags/six anonymous denials,
1,093/1,093 contracts and33/33 history pass. Full unit143/143, backend336/336,
final location12/12 (adds public-map separation case) pass; four actual SQL races
pass/dispose. Initial ride browser17/20, then8/8 focused corrections/new GPS and
3/3 mapped-publication/chat/call pass: passing union25 ride scenarios plus two
communication cases, not one clean25-case run. Synthetic planner screenshot
inspected; TypeScript/lint pass. Next versioned Android map-beta build/launch.
Moving-phone/two-device GPS and native permission/road coverage remain manual.
No new APK/publication claimed yet. Preserve owner verification-guide edit.

MAP-25-ROUTES: added the public start/destination-plan publication transaction,
preserving the original RPC and its current approval, operation-retry and seat
invariants. Route plans are separate from private GPS and exposed only through
the existing authorized map DTO. Direct MapTiler shortest/fastest client validates
bounded geometry and uses temporary personal caching; no provider proxy/shared
cache. Server reservation caps:10 requests/account/day and5,000/pilot/month
(40,000 routing units), provider allowance still authoritative. Local route/map/
real-client suites26/26 pass; synthetic provider probe200. Migration prepared,
not yet applied. Inline UI/private-location integration is still in progress;
this commit does not claim a new APK or live GPS acceptance.

MAP-25-BASE: owner approved embedded-map/road-route/private-live-GPS extension.
Added no-key OpenFreeMap light/dark Android styles and lazy browser MapLibre
renderer with pin/road/participant layers and list fallback. Pinned web5.24.2
(embedded worker) and SDK-compatible Expo Location58.0.23. TypeScript/lint,
map unit3/3 and web static export pass. One direct synthetic Lahore shortest
route returned200/1.565km/328.454s and coordinate geometry; provider entitlement
evidence, not user-trip/GPS acceptance. No hosted setting/schema or native
permission changed in this foundation. npm reported seven SVG/tooling-chain
advisories; no blind/major dependency fix applied. See LIVE_MAPS.md. Next:
inline maps, public route plans/routing budget, private foreground sharing.
Preserve the owner's separate SUPABASE_VERIFICATION_SETUP.md edit.

QA-24-PC-COMPLETE: completed broad authenticated browser coverage133 cases:
127 passed/6 failed in27.4m. Corrected test-only Google callback waits (bounded30s),
four stale dark palette goldens and the exact read-only staff-support mock.
Final13/13 targeted cases pass in3.3m, covering all6 initial failures. Passing
scenario union is133; no single clean133-case run is claimed. Fresh TypeScript/
lint and56 live anonymous denial checks pass. Schema1035/history31 match and
complete public beta.6 checksum passes. Existing131 unit/320 backend and native
results remain separate; no application/backend/dependency change or new build.
Updated stale operations/recovery/staff guide milestones using actual metadata
and the preserved17 December55-table drill log. SDK/JDK check passes;0 authorized
devices, and the initially stopped ADB daemon was restored after checking.
Owner explicitly unavailable for private tests: no inbox, phone, HD/p95/network
or institutional pass claimed; no new real account/call/push/config/role changes.
Preserve the unrelated local SUPABASE_VERIFICATION_SETUP.md edit. Continue normal
review/commit/push and merge the QA handoff through a PR into main.

QA-24-ARTIFACT: resumed on develop from the verified22 December main merge
5da6f93199baedd76bfc3d8b7b73cab0407f1491; both branches initially matched.
Complete public beta.6 download now passes:33,776,464 bytes, SHA256
F937FF952F41BAC33A5BAE9D9BB3AC7F16F3FF6F027A044355375155468E9B8A.
Retained validated public range1,048,576 bytes plus native HTTP206 resume of
32,727,888 bytes; independently hashed the complete downloaded file. No rebuild,
asset replacement, app source or hosted configuration change. This closes the
earlier public-download gap. Read-only schema1035/1035/history31/31 match;
pilot aggregate below50% thresholds, deletion disabled. Full133-case authenticated
browser regression is RUNNING, not yet accepted. No authorized Android device
connected; preserved AVD available. Owner cannot test privately right now, so
fresh inbox/physical-phone and institutional acceptance remain open. Preserve
the unrelated local SUPABASE_VERIFICATION_SETUP.md edit.

MAIN-HANDOFF-22: owner explicitly requests current project and finalized README
on main. Final README covers install/current APK, features, verification and
three staff roles, support, recovery, setup, recorded QA, operating limits and
team. Authorizes PR #1 readiness/normal merge commit, preserving incremental
history and develop for future work. Historical draft-only notes below are
superseded; manual fresh-signup/phone/HD/p95/network/institutional acceptance
remains open. No application, migration, hosted setting or APK change is part of
this documentation/branch handoff. Use the actual Git/PR merge record:
https://github.com/Hassaan-Ahmad906/SathChalo/pull/1 . Preserve the unrelated local
SUPABASE_VERIFICATION_SETUP.md edit; do not stage or discard it.

BETA-06-CLOSEOUT-22: published academic prerelease0.1.0-beta.6/code7 from
source4008a3e5ae80e12df8b3f2b75fc36de7a8a65dab. Public tag/source, APK size and
server digest match. Independent full download timed out at27,734,080 bytes/120s
and26,770,292 bytes/240s; no full downloaded-file checksum pass claimed.
Final rerun:131/131 unit,320/320 backend,14/14 affected Auth browser (3.5m),
TypeScript/lint pass. APK signature/16KB alignment/standalone/permissions and
three known-server-key absence checks pass; current history113 commits/3.84MB
has no credential findings. Preserved AVD Home evidence is retained separately.
README, installation/account guides, acceptance/plan/setup and beta.6 handoff
now identify the current artifact and separate completed features from manual
acceptance. Owner confirms recovery on a Google-origin account; it sets a
SathChalo password, not a Google password. No app source, live Supabase setting,
role, billing or main/PR state changed. Updated the existing PR description
to the final scope/evidence; it remains draft from develop into main. Keep fresh signup/phone OTP, old-password
rejection, HD/p95/network and institutional gates open. Preserve the unrelated
owner edit in SUPABASE_VERIFICATION_SETUP.md. See APK_BETA6_HANDOFF.md.

AUTH-RECOVERY-ACCEPT-22: after replacing the live Reset Password template and
requesting a new email, the owner reports "done succeed" for the private PC
recovery journey: numeric code received, password updated, and new-password
sign-in opens Home. This is owner-reported acceptance, not tool-observed inbox
or phone evidence. It supersedes the earlier link-template blocker below.
Fresh unused-address signup, old-password rejection and physical-phone OTP/reset
remain unverified. No further live settings, users or credentials changed.
Beta.6/code7 remains the current local APK; no source change/rebuild is needed.

AUTH-LIVE-22: owner confirms the earlier signup recipient was an ALREADY registered
Google/password account, consistent with generic signup obfuscation and0 new rows.
Owner confirms reset EMAIL arrived, subsequently clarifies it contains a URL.
SMTP mail receipt passes; numeric OTP delivery does NOT. Supplied complete Token
Reset Password HTML inline; owner must save that template/request a NEW email.
Code redemption,
password update and new-password sign-in result requested privately and pending;
fresh unused-address signup and phone OTP acceptance still not claimed. No further
settings changed or messages sent by tools. Beta.6/code7 native Home launch passes.


AUTH-DELIVERY-22: beta.6/code7 built/checked locally and data-preserving AVD
install/Home launch passes. User reports code-entry form but no email. Read-only
recent counters0 accounts/0 admissions/0 reservations; asked whether the address
was already used for Google/password login (existing-account obfuscation is
recorded by the pinned SDK). No cause or delivery success claimed. No accounts
were deleted, no confirmation bypass, no SMTP/other setting changes. Need private
recipient test outcome/sanitized Auth error if genuinely new. Current local preview
8083 signup/reset return200. Audit/template files and local APK are reviewable.


AUTH-ACTIVATE-22: owner explicitly confirmed Confirm Signup OTP template saved
and approved ONLY the existing signup switch plus audit entry. Executed reviewed
supabase/setup/enable-email-signup-approved.sql once; public readback confirms
registration ON, confirmation required and .edu.pk suffix. No SMTP/Google/MFA/
redirect/other settings changed; activation sent0 emails/created0 accounts.
Private inbox verification requested; actual receipt/confirmation/reset still
unverified until the owner reports the result. Source4008a3e is pushed; beta.6
native build is running. All131 unit tests, prior319 backend plus activation4,
focused signup/recovery2 and existing layout3 pass. See AUTH_AUDIT.md for exact
subjects/bodies/dashboard steps and supported/unused flow distinctions.


AUTH-AUDIT-22: owner confirms Gmail SMTP configured and explicitly forbids live
settings changes without approval. Audited source/server-policy/tests/history;
read-only providers/confirmation checks pass, application signup remains OFF.
No live templates, controls, redirects, users or credentials changed. Signup is
.Token/type=email; Google callback is initiating PKCE only. No hardcoded3000 in
tracked app/auth setup. Added isolated non-persisted recovery client and code+
new-password screen (type=recovery), always logs out/disposes; main session and
MFA remain untouched. Fixed partial signup-session cleanup and expired-code copy.
Six full HTML/subject files prepared; four unused flows have notification-only
notices, no broken links or claims of support. Review-only narrow activation SQL
is tested locally, NOT applied. Unit131/131; backend complete319/319 plus updated
email activation suite4/4 pass. Browser initial12/14: cold signup timeout and an
incorrect SDK-payload test expectation; corrected focused signup/recovery2/2 pass.
TypeScript/lint pass.110 historical commits/3.78MB scanned with zero findings;
ignored credentials/public-env-name checks pass. Actual sender/TTL/redirects and
real inbox/phone acceptance require private confirmation/approval. See
AUTH_AUDIT.md and AUTH_EMAIL_TEMPLATES.md. New recovery requires updated app;
beta.5 supports signup OTP but lacks recovery screen. Build beta.6 next.


QA-FINAL-01: Docker now responds29.7.2 after its delayed startup. Actual independent
PostgreSQL17.12 mixed-provider signup races3/3 pass: email-first and Google-first
competition for the final pilot slot, plus concurrent exact email retry. Test
fixture initially retained orphan admission markers between cases; reset those
only in the disposable test fixture, rerun passes. No application policy change.
Expanded local dump/restore passes55 identical tables, public directory403 active
locations, email gate OFF, trusted confirmed-email token claims and private-table
denial, RLS/campus boundaries, exact retry and seat restoration. Both containers
are test-owned, network-isolated/no host ports, and disposed. No hosted Auth/data,
email, call or billing action. Beta.5 app source/binary unchanged; no rebuild needed.
SMTP/template confirmation and actual phone/second-account readiness requested
privately; no answer yet, so do not enable email or claim physical HD/performance.


BETA-05 checked and published17 December: source e983e3788e04bf964247b0c6f194364d54e64487,
version0.1.0-beta.5/code6,33,764,760-byte ARM64 APK. SHA256
144E42934AB9BCF231EC0B47DEE2BA05BFAC5213C6F15A366577F93AE313E904.
Build4m48s/933 tasks,49 executed. Signature/16KB alignment/standalone bundle,
expected API/ABI/permissions, preceding certificate and three known server-key
absence checks pass. Data-preserving AVD update installs code6/restores Home;
screenshot inspected. This is translated-ARM launch evidence, not new physical
OAuth/email/media acceptance. Initial GitHub upload left an empty draft; inspected
before one retry. Retry uploaded with matching server digest and published a
prerelease. Public source/tag/bytes/digest match; independent full-file download verification did not complete on this
connection. Public range probe206/1024 bytes passes; do not claim a full
downloaded-file checksum. Older releases and main are retained.
https://github.com/Hassaan-Ahmad906/SathChalo/releases/tag/v0.1.0-beta.5
Stable current PC preview http://localhost:8083 is running; welcome/register
return200 without unknown-module errors after cold compilation. Latest source
and tasks42d7e0f/8e74a87/e983e37 are pushed to develop. Email admission remains
OFF pending existing authorized SMTP/code-template setup and real delivery;
no separate mailbox purchase needed. Physical HD/p95/weak-network and new mixed
provider actual race remain as documented. See CURRENT_REPORT.md and
APK_BETA5_HANDOFF.md; no100-percent/production readiness claim.


EMAIL-01: implemented .edu.pk email/password signup, in-app inbox code
confirmation, password confirmation, clear-on-submit credentials, resend cooldown
and campus prefill. Non-university addresses fail before transport and at the
existing Auth hook. Unexpected automatic sessions are cleared. Hook extension
keeps Google/provisioned access and signed MFA claims; new public email tokens
require confirmed matching university email, also on refresh. Shared30-account
reservation lock/cap remains. Migration20261217000100 is deployed DISABLED;
SMTP/code-template setup and real inbox acceptance remain blocked on owner setup.
No emails sent or accounts created by deployment/readiness. Public check confirms
email provider on, confirmation required, admission off. Source/DB tests126/126
client and319/319 backend, TypeScript/lint and complete auth browser13/13 pass;
focused email/narrow3/3 also pass. Hosted schema1035/1035 and history31/31 match.
Mixed Google/email real PostgreSQL race is unrun: Docker Desktop cannot start;
local SQL shared-capacity test passes, not a concurrency claim. Setup instructions
use an existing authorized mailbox; a new mailbox/subscription is unnecessary.
Next: build checked beta.5; enable only after private SMTP/template setup and
owner confirmation delivery. Remaining physical HD/performance acceptance stays
open, with prior genuine phone voice/video and Google acceptance retained.


SIGNUP-CAMPUS-01: account creation requires a searchable active university and
matching campus before Google signup. Home still opens immediately after Auth;
account-bound local preference pre-fills only a new student application. Existing
profiles and server approvals/scopes are never overwritten. Native preference
uses SecureStore; PC preference is memory-only, stores only two catalogue IDs,
and corrupt/unavailable storage cannot undo authentication. Google button stays
in the fixed footer on short phones. Full client123/123 and backend316/316 pass;
TypeScript/lint pass. Initial configured browser10/11 had a reload timeout with
sign-in rendered; final signup/prefill/denial/narrow/reload4/4 and entry3/3 pass.
Earlier profile/staff12/12 pass. Deterministic clock fixes a one-millisecond test
boundary, without changing production display leases. Email .edu.pk registration
is requested explicitly; implementation and secure SMTP activation follow.


DIRECTORY-01: refreshed official HEC pages17 December; parsed university/campus
rows match the reviewed15 December snapshot. Imported286 universities and487
campus/location records as additive deterministic-ID catalogue data. Public
read-only audit matches285 selectable universities and403 locations; restricted,
historical, conditional, uncertain and study-centre records remain inactive.
No existing synthetic-campus IDs, profiles, staff grants or approvals updated.
Local source/RLS/relationship/idempotency/tamper tests4/4 and national staff
response-bound test1/1 pass; TypeScript/lint pass. Profile/staff browser regression12/12 passes. No every-teaching-site completeness or institutional participation
claim. See UNIVERSITY_DIRECTORY.md. Email signup still needs authorized SMTP;
owner requested guidance, now in EMAIL_SIGNUP_SETUP.md. Next: signup campus
selection/prefill and checked current APK, remaining physical acceptance.

GOOGLE-ANDROID-02: owner explicitly confirms Google sign-in issue resolved on
17 December after beta.4/native-crypto correction. Earlier localhost report is
historical; no fresh redirect/config change is needed or claimed. This is owner
phone confirmation, separate from automated PKCE and emulator launch evidence.


GOOGLE-ANDROID-01 artifact: beta.4/code5 built from c12417b in5m49s,
933 tasks/62 executed. ARM64 APK33,745,420 bytes; SHA256
82C524F1D4AA5DD4F0AC135999F771F8B8FF34EB869E87CBB5F47206F6CEE0E7.
Signature,16KB alignment, standalone bundle, preceding certificate match and
three known server-credential absence checks pass. Installed with -r on the
preserved project AVD; version5 confirmed, signed-in Home restored, screenshot
inspected, scoped crash booleans clear. No physical Google sign-in acceptance
claimed. Owner should update the phone APK and retry privately. Local artifact:
SathChalo-0.1.0-beta.4-arm64.apk; no new GitHub release published.


GOOGLE-ANDROID-01: owner reports immediate Google sign-in failure on APK with
Chrome enabled. Public provider and application admission gate are both enabled.
Found no native WebCrypto bridge despite strict S256 enforcement. Added pinned
SDK-matched expo-crypto58.0.9 and native-only missing-operation adapter before
Supabase initialization. Browser crypto, SecureStore, PKCE/code validation and
.edu.pk policy remain unchanged. Real SDK integration test in a Hermes-like
runtime verifies S256 against its stored verifier; focused auth tests9/9 and
TypeScript/lint pass. Full client regression120/120 passes; beta.4/code5
standalone build is running. Physical Google acceptance remains pending; this
addresses a confirmed compatibility gap, not a claimed phone sign-in pass.


STAFF-BOOTSTRAP-02: owner supplied separate coordinator and system-admin
account IDs and authorized the existing test-student campus. Both accounts
are confirmed, non-anonymous, unbanned and have no student profile or previous
staff assignment. Derived a single active scope from the established reviewer,
with two existing student profiles: Demo Main Campus / Demo Lahore University
(fictional). Provisioned one campus coordinator and one global system-admin
assignment through trusted, locked, audited setup, expiring29 December2026
at23:26:58 Asia/Karachi. Each has exactly one active, unexpired assignment;
scope and audit verified by independent read. No account, profile approval,
reviewer privilege, evidence access or authenticator factor was created.
System-admin role alone grants no campus application review. Existing MFA
verification remains mandatory; new staff must enroll/confirm their own TOTP
privately before live workspace acceptance. Role/handler/access tests25/25
pass. Actual account IDs remain only in ignored local setup files. This is a
server-data task; beta.3 already contains the staff screens and needs no new
build for these grants. Directory/email-registration follow-up remains pending.

SPLASH-01 accepted for source/artifact/emulator launch: beta.3/code4 installs
without uninstall or data wipe and restores signed-in Home on the preserved
AVD. First installer wrapper misread the process exit code despite Success;
checked installed version before continuing, with no duplicate installation.
Compiled native resources contain the intended background/artwork. Generated
theme references were inspected for legacy and API31+ paths. Timing captures
landed on launcher/Home rather than the brief native frame, so no frame-by-frame
or physical-phone flash measurement is claimed. The corrected APK is available
locally; beta.2 is retained. Source6a1c1f9 and account docs815cb93 are pushed.

SPLASH-01 beta.3 built: code6a1c1f9, version0.1.0-beta.3/code4;23m25s,
33,717,116 bytes. SHA256F986467B804CFB8ECDF3D0FAA9688AD0303E705B06EAE847AAAAA19E91D71431.
Signature/alignment/ABI/API24/standalone bundle and three known server-key
absence checks pass, with preceding certificate match. Branded launch resources
are present in the compiled APK. Emulator installation/Home launch pass. No phone
acceptance or new public release claimed; see APK_BETA3_HANDOFF.md.

SPLASH-01: owner reports a white screen/unknown shape before the app animation.
Inspected generated native resource: Expo's gray template icon on white was
still used by Theme.App.SplashScreen. New reproducible withBrandedLaunch plugin
sets branded dark window/launch backgrounds, centered unchanged Forward artwork
for API24–30 and explicit system splash icon/background for API31+. React's
existing animation/theme controls are retained. Local prebuild could not clear
generated Android files under sandbox permissions; authorized regeneration
succeeded. Native XML/artwork identity verified; beta.3/code4 build is next.
Approval access is available again for this task; older blocked notes below
describe the prior handoff. National-directory/email follow-up remains pending.

BETA-02 APK BUILT LOCALLY: source3dfe5c08e5f42038ff2a775a6c40644a503a4bc4,
version0.1.0-beta.2/code3. Build19m33s/933 tasks;33,708,248-byte ARM64 APK.
SHA25615D8F0EF1DD13CBDE1926AEED5D557F004BE5A1364983AE52BE1B49DDC187B54.
Signature/alignment/package/API24/ABI, standalone bundle5,320,744 bytes and
three known server-key absence checks pass. Certificate matches beta.1.
Local root artifact is handed to the owner; no new native launch or public
GitHub release is claimed. Automatic approval review stopped an emulator/status
command with an account usage-limit failure. Further approval-dependent
actions were not bypassed. Build/checks completed through the already started
build and workspace-local artifact verification. See APK_BETA2_HANDOFF.md.

New owner follow-up: national university/campus directory, signup institution
selection, university/campus-bound staff, `.edu.pk` email option and account
setup details. HEC research in .cache/directory has286 universities and487
candidate locations; source/status/name validation and import are pending.
No directory rows, new accounts, roles or email admission policies changed.
No custom SMTP answer received; email confirmation remains required and
public email registration remains off. ACCOUNT_SETUP_GUIDE.md documents the
five capabilities/three staff roles and account preparation. These handoff/
guide/status notes are local and uncommitted while approval-dependent Git
operations are blocked. Preserve the separate owner setup-guide edit.

BETA-02 preparation: owner explicitly prioritizes a current-version APK before
the national directory/email-registration follow-up. Version0.1.0-beta.2 /
Android code3 contains the already tested branding/profile/support changes.
Native prebuild/build, artifact/signature/credential checks and download handoff
are next; no successful APK build or publication claimed at this checkpoint.
Keep this source fixed during the first build, then implement the follow-up
and build a separate updated artifact. The owner's setup-guide edit is excluded.

SUPPORT-01: replaces the misleading parent-page verification links with the
saved campus reviewer's explicitly published work contact, email/dialer
actions and location/hours. Account support shows contacts first; no invented
names or silent exposure of staff Auth emails. Reviewers publish/hide their
own contact under Staff workspace after existing signed/online TOTP checks.
Private table and service-only writes; student RPC derives campus from the
caller's profile and filters active, unexpired reviewer assignments. Exact
save retries are idempotent and audited without contact payload. Uncertain
publication requires a reload; role revocation blocks further changes.
Migration20261215000200 and staff-workflows deployed to development; ten
metadata flags, schema1020/1020 and migration history30/30 pass. No contact,
staff assignment or applicant approval was created by deployment. Full backend
312/312 plus final focused17/17 pass. Browser27/27, final8/8 and final contact
reload3/3 pass. TypeScript/lint pass. README rewritten around actual student/
driver verification and three staff role types, with current-beta limits.
Brand/profile task c11199f is pushed. Contact details remain empty until the
assigned reviewer publishes their official work details; the owner supplied
the reviewer role, not an actual email/phone. No APK rebuild or phone mail/
dialer acceptance is claimed. Owner's separate setup-guide edit is preserved.

UI-CLEANUP-03: reused the owner's unchanged Forward Figma wordmark, compact
mark and1024px launcher export. Primary/auth headers display the compact mark;
conversation identity/call controls retain their space. Startup uses the full
wordmark with a short scale/fade after fonts load, bypassed for reduced motion.
Launcher/adaptive/favicon configuration uses the new app icon. No installed
launcher or new APK claim. Profile text fields share a value column; attached
email guidance and a five-segment Step n of5 indicator replace the uppercase
subtitle across all verification steps. Header/form page margins align.
Entry14 scenarios pass across13/13 plus startup render test; profile/verification nine initial passes plus corrected narrow
rerun, TypeScript/lint and Android JS export pass. Initial lint caught render
ref access; animation values now use stable state. Initial progress check
caught absent web ARIA values; native and web progress values are supplied.
Settled320px dark profile screenshot inspected. Current source differs from
the published beta APK. Reviewer-contact workflow is a separate task.

AUTH-09 entry correction: Get started now opens distinct `/sign-up` with
Create account and the official Google button; I have an account opens the
existing `/sign-in` password/Google flow. Reciprocal links switch paths;
old attempt errors remain local to their screen. Uses the existing .edu.pk
Google registration/PKCE flow and opens account-only Home. No public password
signup, new backend configuration or change to verification/role policies.
Entry/layout12/12, configured-auth final10/10, OAuth unit7/7 and TypeScript/
lint pass. Reviewed 320px dark signup screenshot. First typecheck ran before
Expo regenerated its ignored typed-route index; checks pass after normal
server startup, without route casts or weakening types. Source/PC preview
updated; published beta APK is unchanged. Owner setup-guide edit excluded.

UI-CLEANUP-02: selected navigation uses a contained icon pill with a separate
label and unchanged accessible touch target. Inbox cards align names, short
previews, timestamps and unread badges; conversations keep the name above a
scrolling message list, compact timestamps and separate bubbles. Technical
refresh copy is replaced by minimal loading/status indicators; essential
errors, safety and retry controls remain. Verification support links to the
student and driver flows. Requests cards both have short green descriptions.
TypeScript/lint pass. All 30 chat/portal/auth/notification browser scenarios
pass across the broad run and focused rerun; final focused seven also include
outgoing-call identity/cancel. The broad run had one trace-cleanup error from
overlapping test output; the affected pending-portal case passes sequentially.
Reviewed settled 320px dark Inbox, conversation, Home and Requests screenshots.
No backend/security change, new APK or new release; source/PC preview only.
Owner's unrelated Supabase setup-guide edit remains excluded.

UI-CLEANUP-01: owner authorizes a first shared visual cleanup in app and Figma.
Inspected forward wordmark98:4478 and existing compact/transparent/launcher
variants; preserve their artwork/proportions and mint accents. Figma semantic
Dark surface/canvas/tint/line synchronized and read back as #101C17/#070E0C/
#142B22/#263C32 (session4b8e1bf1-31da-4d41-866d-32dd4b7ac0af). App uses same
palette; medium52px tabs/buttons,52px fields,16px form padding and comfortable
20px form gaps. Phone glyph replaces desktop System icon; secondary guide is
a fading dismissible modal. Removed sample login email and redundant Home/
Requests/login reassurance copy; required labels, domain guidance, errors,
verification and navigation remain. Press feedback added; existing shadows kept.
TypeScript/lint pass. Portal11/11 and all10 entry scenarios pass across initial
9/10 plus focused welcome rerun; initial cold-load timeout retained. Settled
320px dark Home/Requests screenshots reviewed; fixed wrapped Offer label with
12px button side padding and reran narrow case successfully. This is a source/
Figma UI pass, not a rebuilt APK or a new published beta. Existing owner setup
guide edit excluded. Logo asset replacement and broader screen-specific polish
are not claimed by this shared first pass.

BETA-01 RELEASED: v0.1.0-beta.1, source a17b9d24c2ff0445983941d9b7c496af033d2f1e.
https://github.com/Hassaan-Ahmad906/SathChalo/releases/tag/v0.1.0-beta.1
Final ARM64 APK33,677,024 bytes, SHA256
5CEE5523344D9B7FF90C2A7D8497B7DBC72C735F961F426347C673C254C43D55.
Build21m40s/933 tasks901 executed. Signature/alignment/versionCode2/API24/
permissions/three known-server-key checks and preceding-certificate match pass.
Public asset downloaded independently, exact hash/bytes and tag source verified.
Preserved AVD beta Home restores with data retained; stalled installer recovered
by graceful cold start and non-streaming update. ARM translation launch only;
no new matching-ABI/phone media claim. Real private university Google Home and
trusted identity/no automatic approval or staff role audited. Gate on, direct
public signup403, password retained. Synthetic recovery52/52 tables; client118,
backend304, Google races2 alongside prior38, schema999/history29 pass. Full source
scan92 commits/zero leaks. Latest pilot4 accounts/2 profiles/9 rides/6 bookings,
14 objects281091 bytes, db19265203 bytes, zero active calls/push registrations;
deletion off. Beta is not full physical/HD/p95/institutional acceptance. Owner
requested publication; main unchanged, PR draft. Older pending-beta notes below
are historical. Source and actual release evidence are in BETA_RELEASE.md.

AUTH-08 client/beta candidate: Google PKCE system-browser flow, exact callback
validation, same-origin PC popup return, cancellation/denial and account-only
Home entry implemented. Google accounts see Google password guidance, while
provisioned password management is retained. Pinned expo-web-browser58.1.0 and
explicit plugin; app version0.1.0-beta.1 / Android versionCode2. Full client118/118,
static checks, eight configured-auth browser scenarios, two final account-support
scenarios and ten entry/layout scenarios pass. Owner enabled both hooks/provider
and exact redirects. Live check confirms Google and password enabled; direct
synthetic non-Google signup rejected403 by the intended hook, no session. App
gate enabled only after that check. Actual private Google sign-in/native APK and
beta publication remain acceptance steps; do not claim them from fixtures.
Compatibility check recommends eight newer baseline patch/minor versions;
retain the previously tested locked SDK baseline for this beta and record the
advisory, not an untested force-upgrade. New browser module matches installed SDK.

AUTH-08 server: owner requests Google .edu.pk-only sign-in and a checked beta.
Additive migration 20261215000100 is installed in development, Google gate OFF.
Before-create and access-token hooks reject personal/deceptive domains,
unverified/mismatched linked identities and OAuth refresh bypass; preserve
password/TOTP accounts and app verification gates. Expiring serialized signup
reservations account for Auth invoking the hook outside its insertion
transaction. Ten new SQL cases, full backend304/304, two new real PostgreSQL
races, thirteen hosted metadata checks, schema999/999 and history29/29 pass.
Initial race helper declaration order corrected; later rerun passes. Initial
hosted helper invocation was denied by the read-only role; metadata-only checks
and complete schema agreement validate deployment without broadening grants.
Owner has configured Google Cloud; provider still disabled per live public
check. Activate the two newly created Auth hooks and exact app redirects before
enabling the Google application gate. Client PKCE integration and beta build
are in progress; no live Google success or beta publication claimed yet.

Final handoff: source d4e0368 is pushed/origin-verified. Current ARM64 phone
APK is 33,622,361 bytes, SHA256
4C51E8C95969CCBC19C48108E707B91FA09984C0DED578FE41B43C6D08B9D878.
Separate x86_64 package installs with the same certificate and retained driver
Home; both 5,274,764-byte bundles match. Signature, alignment and three known
server-key checks pass. Current phone installation is not yet confirmed.
All MVP modules are implemented; feature freeze remains. Live private-MFA
report resolution/campus overview, denied-camera audio fallback and native
missed-message recovery pass as detailed in CURRENT_REPORT.md. Final proactive
audio integration attempt has both provider identities/tickets but ends after
21 seconds before native Connected confirmation; no weak profile was applied.
No network-quality pass or root-cause claim. Zero active calls; all 29 scoped
synthetic rooms absent. Network/permissions/screen1 restored, host mic off.
37/60 monthly invitations, below 48 pause; no further optional trials planned.
Final physical routing/permission/network/HD/p95 and institutional operating
acceptance remain. Older pending-sign-in/rebuild notes below are historical.

## Current phase

RESUMED on 13 December at the owner's explicit request to complete the application. The earlier break snapshot is preserved in [RESUME_CHECKPOINT.md](RESUME_CHECKPOINT.md). Current evidence is in [CURRENT_REPORT.md](CURRENT_REPORT.md).

PHASE 2 - DEVELOPMENT AUTHORIZED. Portal/authentication, verification, rides,
maps/matching, chat/inbox, FCM, feedback and minimum staff workflows are
implemented. Standalone APK and actual push receipt/tap pass. Evidence retention
is deployed, deletion disabled. Phone/browser reception is demonstrated;
remaining physical controls/network/performance acceptance,
operational and release acceptance remain. Home is the signed-in destination;
applications are under Requests. CURRENT_REPORT.md is the current snapshot;
dated checkpoints below preserve their evidence at the time.

FCM-02B: private dispatcher, per-device receipts, expiring one-use scheduler proofs, lease-bound callbacks, retries, generic call alerts and no-idle-HTTP scheduling are implemented and deployed to development. Zero-send authenticated warmup, ten hosted metadata checks and seven public denials pass. Push remains disabled pending native controls/delivery. Backend 254/254, actual PostgreSQL races 29/29, notification browser 4/4, TypeScript/lint and Deno check/lint pass. Twenty-two additive development migrations are applied; CLI history remains unreconciled. Next: native opt-in/token lifecycle and actual delivery, then feedback/minimum staff, operational checks and final media/device acceptance.

FCM-03 client: Expo notifications 58.1.11, explicit opt-in, native-secure proof/choice, fixed-bearer registration, rotation, account-switch/logout cleanup and inbox-only taps implemented. Client unit 87/87 and static checks pass. Nineteen distinct auth/portal/inbox browser scenarios pass across the initial run and targeted rerun (two initial timeouts during the native build). Standalone ARM64 build, signature/alignment/known-key scan and install-over-existing with restored Home pass. Current download is 33,543,037 bytes, SHA256 AD2166351795F13CD666D13B9189A1595CB99E728BF3BB31CD22DB1148105C3A. Native permission/delivery acceptance is next; configuration and registration are not proof of receipt.

Latest approved scope and remaining-time changes are recorded in [SCOPE_UPDATES.md](SCOPE_UPDATES.md). Target universities across Pakistan; PUCIT is a sample/team institution. Dark/system appearance is required. Preserve Figma spacing in code; center caller identity.

FB-01 (13 December): completed-trip ratings, private counterpart reports, exact-reference reconciliation, trip/chat entry points and eligible rating aggregates are implemented and deployed. Development has 24 applied additive migrations. Feedback SQL 8/8, actual-client/SQL 3/3, real feedback races 3/3, client unit 90/90 and static checks pass. All 28 distinct affected browser scenarios pass across initial/focused rerun after redundant driver status labels were removed. Hosted metadata 10/10 and anonymous denials 4/4 pass. Full local backend 278/278 includes the next staff draft, still awaiting publication/deployment. Next: staff mobile/deployment, push receipt and remaining integration/operations. Current APK is the preceding 6b737aa client; final rebuild must include feedback.

FCM-04 progress: Android permission observed granted, app On state and one valid private installation confirmed; zero sends/OS receipts demonstrated. The denial choice was not observed. Push is enabled only for controlled development QA and must be disabled outside it.

STAFF-04 (13 December): scoped moderation/appeals, privacy-preserving campus
summaries and system-admin staff/audit screens are implemented. Migration 004
and the signed-MFA endpoint are deployed: development now has 25 applied
additive migrations. Hosted metadata 10/10 and public denials 9/9 pass. Nine
SQL, nine HTTP, six new client and four real PostgreSQL staff races pass.
All 24 distinct affected browser scenarios pass across initial/focused rerun;
the initial expiry-format defect was fixed. No new real privilege assignment.
Live staff interaction and the updated APK remain acceptance work. See
[STAFF_WORKFLOWS_SETUP.md](STAFF_WORKFLOWS_SETUP.md). Next: required search
filters, native rebuild and live push/media/operational checks.

STAFF-04 final regression: backend 280/280, client 96/96, TypeScript and lint pass.

DISCOVERY-02 (13 December): FR-04 hard origin/time/seat/price/rating/public-pin
distance filters implemented and deployed in additive migration 005 (26 total).
Five SQL, two actual-client/SQL and all 20 ride browser scenarios pass;
TypeScript/lint and five hosted metadata flags pass. Filter failures never
return unfiltered rides. Final APK/native acceptance is next. Stable review
HTTP 200 with no unknown-module/resolution error is confirmed at localhost:8083;
the owner has been asked to restore Student2 privately for live push/media QA.

OPS-01 recovery (13 December): actual local PostgreSQL dump/restore passes with
identical content across all 47 tables, RLS, campus/private denial, exact retry
and seat restoration. Disposable network-isolated data removed. This is
synthetic application recovery, not hosted Auth/Vault or Storage-binary backup.
See RECOVERY.md. Student2 Home is now confirmed for paired QA.

APK-02 / FCM live (13 December): source bf3cf39 standalone ARM64 rebuild passes
in 3m9s; signature/alignment/known-secret checks and matching-certificate update
pass, data retained. Current download is 33,618,861 bytes, SHA256
6B5F498012C79B35FBD7A75B36B5395C81737A2302C6B3458E04041636DAFB41.
One genuine Student2 booking produced a successful FCM receipt and background
OS notification. Generic body and authenticated Notifications-only tap pass.
Fresh paired video connects and remote audio plays, but decoded remote video
still fails; test ended after 46 seconds. Codec/EGL flags are diagnostic leads,
not a confirmed cause. Software emulator graphics/physical testing is next.

OPS-02 (13-14 December): private 30-day evidence retention worker, one-use
proof/lease, canonical Storage API deletion, hold serialization and final pause
guard implemented and deployed. Hourly SQL job configured; deletion remains
disabled. Twenty-eight additive migrations applied. Ten hosted metadata flags,
six public denials, nine focused SQL/HTTP cases and two real hold/claim races
pass; Deno/static checks pass. Initial full regression 293/293 backend and 98/98
client passes; final guard adds one SQL case already covered in the focused run.
Dry run: zero due/held/completed requests, no hosted deletion. See EVIDENCE_RETENTION.md.
Final backend 294/294 and client 98/98 pass. The combined concurrency run is ongoing.
Final combined PostgreSQL concurrency now passes 38/38; test-owned data removed.

APK-03 (14 December): current source c092a29 ARM64 preview rebuilt in 4m2s,
33,620,065 bytes, SHA256
C7BE911A16277FADA60C7E2CE1684AB7AF4065FC9C799C48A6D02DAA0854378B.
Signature/alignment/known-secret checks and data-preserving emulator install
pass. Owner confirms installation and driver Home on Redmi Note 13 through an
APK-only temporary Wi-Fi transfer; wireless debugging is unnecessary. Physical
media acceptance remains open. Existing call fixture is past departure; the
owner is preparing a fresh synthetic ride in the phone UI. Emulator restoration
currently needs private sign-in. Full-history credential scan: 76 commits, zero
remaining findings after one exact reviewed recovery-prose fingerprint.
Dependency audit: six moderate SVG/toolchain entries, zero high/critical.
See DEMO.md for the assessment flow and remaining actual device acceptance.

CALL-05 (14 December): reproduced a separate availability-read defect: one
failed get_call_setup read hid call controls until navigation. Foreground
availability now retries after five seconds and refreshes successful checks
once a minute; background cancels reads/timers. No automatic invitation or
capture retry, and server gates are unchanged. The new test failed before the
fix; all ten call UI cases now pass. TypeScript/lint pass. Updated APK next.

## Latest physical-call checkpoint

CALL-11: proactive audio choice implemented in connected video, preserving the
same in-place switch and security deadlines. Full client 111/111, TypeScript/
lint and focused accepted/small-screen call browser 2/2 pass; latest complete
call suite remains 10/10. An actual render test fails before/pass after.
Final source d4e0368 phone/emulator bundles include this action; see handoff above.

Latest live acceptance: final source73 matching-ABI camera denial/Continue with
audio connects BOTH clients; two tickets, caller ends at 31 seconds. Original
camera grants/flags restored. New native video also connects with both provider
identities; 128 kbps/80-400ms measurement ends safely without confirming the
SDK warning/fallback, so weak-network quality is not yet marked passed.
All network settings restored. Native missed-message recovery is observed once
and hosted exact-body count is one; wrong-RPC observer failure retained, no
resend or latency claim. Actual private-MFA reviewer dismisses ONLY the exact
synthetic report and opens campus overview; low-count demand suppressed.
Hosted audit verifies reviewer76e47362, dismissal/audit and unchanged target
status with no warning/restriction. No role assignment or raw secret access.

Driver guidance fix (14 December): removed the obsolete approved-driver
"publication is coming soon" sentence; approved drivers are directed to Offer
a ride from Home. No layout/authorization change. Existing pending/rejected/
approved status browser case passes (50.8 seconds overall), lint passes, source
scan finds no remaining coming-soon/not-implemented copy. Final APK rebuilds
must include this text. x86_64 e840fe0 install-r passes, primary CPU ABI confirmed
x86_64 and driver Home restores with data retained. Initial certificate inspection
was interrupted by a system-Java warning; pinned Java17 resolves it before any
install. Reviewer/Student2 private sign-ins remain pending; no live call started.

APK-06 build (14 December): e840fe0 ARM64 preview built in 1m41s, 33,622,389
bytes, SHA256 A20AF1BDD6D7D7CF6622BBF0A428DD5F41F3640C42D63E7F43D1320811404969.
Signature/alignment/three known-secret checks and same-certificate comparison
pass. Verified APK-only private-LAN transfer: byte hash matches, private paths
404 and unsupported method 405. Owner phone installation remains pending.
Separate x86_64 preview built in 10m55s, 34,995,610 bytes, SHA256
B44998225223F9EB5809704CE1E043AB1E61E6E9BF2CB400DFA46C554DE40B54;
same strict checks pass. ABI-aware verifier defaults ARM64 and rejects wrong
ABI; separate inspection/cache prevents replacing the phone download. AVD
starting for same-certificate update. Source tests 110/110, call browser 10/10.

CALL-09 (14 December, late session): reproduced/fixed denied-attempt audio
cleanup stopping the next fallback, setup deadline not immediately closing
pending capture, and both Android denied-dialog foreground ordering cases.
Idempotent owned cleanup, awaited prior shutdown, cancellation-aware audio
startup and late-track stopping added. Seventeen focused media/permission
regressions, TypeScript/lint and ten call browser cases pass (1.7 minutes).
Final full client suite passes 110/110 in 17.3 seconds. Native origin/price/seat/rating filters and
dark/light visual review pass, original System appearance restored. Fresh
synthetic ride published through native UI; completed history retained.
Reviewer and Student2 private sign-ins are pending in reopened labelled windows.
Next: commit/push fix, architecture-matched emulator build and updated ARM64 APK,
then bounded live fallback/network and scoped synthetic staff acceptance.
Owner setup-guide edit and independent ABI-verifier change remain excluded.

Final handoff check (14 December): 13f925a pushed/remote-verified; main remains
254408e, draft PR #1 description updated. All-ref credential scan at this head:
84 commits, zero leaks. New APK is available at the project-root preview name;
driver Home is open on the emulator, localhost:8083 retained. Reviewer sign-in/
MFA is still pending in the labelled isolated acceptance window; no staff action
was performed without it. Exact synthetic report reference is in ignored cache,
and the planned dismissal/summary helper is guarded to that report. Resume this
check after private reviewer sign-in, then physical fallback/routing/network and
operational acceptance. Do not mark those unobserved checks passed or merge main.

APK-05 / JOURNEY-01 (14 December): source 8ba5107 standalone preview rebuilt
in 2m36s, 33,621,737 bytes, SHA256
574C5924177B29727AE4DA110C5FC15FACE2C2A645B34D2195DDC7ADC3F403AA.
Signature/alignment/three known-secret checks and matching-certificate update
pass; driver Home/sign-in retained. Genuine synthetic booking accepted, trip
started/completed natively, driver chat/calls paused while driving. Student2
History/5-star rating/private synthetic report pass; hosted read confirms one
rating and completed ride/booking. Closed native chat is read-only. Native
notification denial/inbox fallback and explicit opt-in/opt-out pass, no send.
Original OS permissions/flags and stay-awake 1 restored, host mic off, Home open.
Zero active calls/devices; all 24 fixture rooms absent; 32/60 monthly invitations
after 50% review, no more optional trials. Latest new-APK fallback connects both
provider identities/tickets but ends at 28 seconds before UI Connected is
confirmed; physical fallback/routing/network acceptance remains open. Reviewer
window is prepared for private existing-account/MFA sign-in and exact synthetic
report dismissal; no role assignment or account restriction planned.

CALL-08 (14 December): Android emulator microphone and camera denial both show
Permission needed without native capture. Microphone trial issued only the
caller's ticket. The original camera-to-audio trial connected both provider
identities but ended before connected UI was confirmed; not counted as a pass.
Fixed a separate confirmed fallback gap: stop receiving remote video and switch
an already-connected room to audio in place, avoiding a departure/rejoin.
Three focused policy/hook regressions, TypeScript/lint and all ten call browser
cases pass. Initial browser run was 8/10 with two conversation-loading timeouts;
the complete rerun with the emulator closed passes 10/10 in 2.9 minutes.
Native permissions/UI flags and prior stay-awake setting are restored. Driver
accepted the genuine synthetic booking and Student2 sees Seat confirmed.
Updated APK and combined native trip/feedback acceptance follow.

CALL-07 (14 December): genuine authenticated block during an accepted native/
browser room returns 200 and retires it as revoked/eligibility with two issued
tickets, both provider identities previously connected, no end action. Native
and browser revocation observed; explicit unblock restores messaging without
resurrecting media. Programmatic existing chat control under modal, not a
physical in-call control demonstration. Native permission tests follow.

APK-04 / CAP-01 (14 December): c197b98 preview rebuilt/verified in 1m37s,
33,620,057 bytes, SHA256
5FAB03FAD6E3A8ED02200B4B47BCE3D04CE7E8B182C1E73D5AC8EF75689391FE.
Matching-certificate install-r restores approved driver Home with data retained.
Actual native emulator/browser call auto-ends at 270 seconds from acceptance
(263 from connected UI), reason limit, two tickets, no active calls/twelve rooms
absent. Client receipt also exists; no exclusive-worker claim. Kept only the
test AVD awake and saved its prior setting; restore after remaining tests.
Extra browser driver sign-in is no longer needed. Live blocking, native
permission/fallback and combined trip/feedback checks follow. Redmi update to
the new artifact remains pending; owner guide edit stays excluded.

AUTH-07 (14 December): fixed logout waiting behind a pending refresh and
duplicate parallel refresh requests by using the pinned SDK's supported default
coordination. Two actual-SDK tests fail before/pass after; full client 100/100,
auth browser 4/4 and TypeScript/lint pass. SecureStore/web memory/PKCE/online
validation unchanged. APK rebuild follows final client changes. Isolated
driver test window is open for private sign-in; live cap/block/permission and
end-to-end trip/feedback tests follow. Owner guide edit remains excluded.

CALL-06 (14 December): actual Redmi-to-PC video/audio reception passes with
46 decoded remote video frames at 360 x 640, PC mute/unmute and protected end;
both provider identities connected and scoped rooms were subsequently absent.
Owner confirms phone-side video. After an initial inaudible/missed sample, a
final owner-initiated voice trial had two issued tickets/both identities
connected and owner-confirmed audible PC test tone on Redmi. Its accepted-to-end
interval was ten seconds; helper timing is not counted as a measured 20-second
sample. Physical voice previously connected for 114 seconds before
the callee ended it (121 seconds from acceptance). Automatic cap is unverified.
Deployed server-only room-admission timeout correction: four seconds for room
creation, cleanup still 1.5 seconds. Delayed-response test fails before/passes
after; adapter 4/4, HTTP 13/13, both endpoint Deno checks/lint pass. Current APK
is unchanged. Remaining actual device/audio/network/revocation/staff acceptance
stays open; do not mark release-ready. Stable localhost restarted after checking
ownership and returns 200; test AVD stopped without wiping data to free memory.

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

## DB-10 Atomic seat booking - 5 December 2026

DB-09 is pushed/origin-verified as 89a320b1ef1170b4740383f2607ce7dffc2f0268. Implemented/applied additive migration 20261205000200 after isolated local validation and a no-conflicting-table development preflight. Protected request_booking, accept_booking, reject_booking and cancel_booking derive actor/ownership server-side. Pending requests reserve no seats; acceptance locks/rechecks profile/directory/credential/vehicle/ride then booking and decrements once. Requests/acceptance require both current same-campus students, departure-covered student/licence validity, approved driver/vehicle/category and current capacity. Duplicate active/self/foreign-pickup bookings are prevented by constraints and guarded RPCs. Agreed contribution is copied from the locked ride, never supplied by a passenger.

Private operation receipts reject changed action/target/payload and exact retries return current booking status without restoring old state. Confirmed pre-departure cancellation releases one seat; repeated cancellation is a no-op for seats/events. Original participants may withdraw or the original driver reject after verification expiry/revocation, without gaining any new ride access. Direct API/service table writes and private-helper execution remain denied. Owner-only column-whitelisted notification reads are permitted; minimal notification and private retry-outbox rows commit with the booking. No worker/FCM delivery is implemented yet.

Validation: full backend 146/146 (sixteen new booking cases), TypeScript/lint pass, eight hosted read-only metadata flags and ten anonymous REST-denial checks pass. Seven actual overlapping races pass using separate PostgreSQL 17.12 backend PIDs with observed blocking: final seat, identical accept retry, repeated cancellation, duplicate requests, cross-ride operation collision/rollback, revocation versus acceptance, and acceptance followed by waiting cancellation. A new local Docker container used a digest-pinned official image, no network/ports/host mounts and tmpfs-only data; it was removed after testing. No Supabase key, hosted booking, account approval or real document was used/created by tests.

Commit/push DB-10 as its own completed task and refresh draft PR #1. Preserve the owner's SUPABASE_VERIFICATION_SETUP.md edits. There are eleven applied development migrations with CLI history still unreconciled; do not blindly db push. Next: ride cancellation/start/completion, scoped ride/booking reconciliation reads and approved mobile publish/discovery/booking/trip screens. Retention/reconciliation workers, quota hardening, maps/matching, chat/media/FCM and physical-device/release validation remain open. No release-ready claim.

## DB-11 Trip lifecycle and participant reconciliation - 5 December 2026

DB-10 is pushed as af67c9e06fe622cc427e0d7c3d68c678035bd041. Added driver-only open-ride cancellation, start and in-progress completion with private operation receipts/current-status replay, timestamp constraints, pending expiration at start, atomic booking transitions and per-event notification/outbox deduplication. Start rechecks current driver/vehicle and all confirmed students under ordered shared profile locks; a newly confirmed participant outside the initial lock set causes safe reconciliation instead of using an unlocked approval. Cancellation/closure after expiry only removes access. No route/time/fare edit is allowed.

Participant-only get_ride/list_my_trips and owner/kind-scoped resolve_ride_operation return whitelisted public-landmark/status/terms DTOs. Visitors require current same-campus eligibility; passengers never receive others' bookings. Historical participants retain only their existing trip data; changed-campus/restricted passenger names are masked from the driver's view. Lists are bounded to fifty recent entries and detail booking rows to one hundred, with active rows first. Resolver distinguishes publication/booking/trip operation domains and never resubmits.

Local backend 155/155 and twelve actual PostgreSQL lock races pass, including cancel-all versus acceptance, start versus acceptance and repeat trip completion/cancellation. Static checks pass. Development preflight passed; deployment results are recorded in TEST_REPORT. No hosted trip or booking was created/changed by tests, no key/provider/dependency/billing change. Commit/push this independent backend task before connecting the approved mobile ride flows. Preserve the owner's unrelated Supabase guide edits. Next: mobile publication/discovery/booking/trips using the approved Figma frames and authorized public-landmark fallback; notification dispatch/maps/media remain unfinished.

DB-11 deployment: additive migration applied successfully to development; all seven lifecycle metadata flags and sixteen anonymous REST denial checks pass. Twelve development migrations are applied, with CLI migration history still unreconciled. No hosted trip mutation/test approval was performed.

## RIDE-01 Mobile ride and booking flows - 5 December 2026

DB-11 is pushed/origin-verified as 09aa6bfafb5e111e7dffc3fcaf32e188ecdc3b6a. Connected Home > Find a ride / Offer a ride / My trips to /rides, /rides/offer, /rides/trips and /rides/[id]. Preserve the three approved portal tabs. Implement day/destination list discovery, public landmark detail/pickup selection/request confirmation, a four-step approved-vehicle/public-route/departure/seats/manual-PKR/review publisher, upcoming/history and driver accept/decline/cancel/start/complete controls. Driver and passenger bookings are rendered separately. Closed own bookings remain visible, normal Back returns to the source screen and direct detail links fall back to My trips. No fabricated activity, stars, distance, map or AI score.

Reuse existing Screen/FormCard/Field/SelectionField/Checkbox/Button, semantic light/dark appearance and Lucide icons. Hide scroll indicators while retaining necessary touch/keyboard scrolling, 24 px margins, readable type and 48+ px targets. The primary Choose public pickup action opens a focused stage, following approved P06/P07/P08, so a disabled review button does not hide a selector below the fold. Public list/landmark fallback needs no map service setup. Use Expo's existing native/web uuid export for operation IDs; no dependency/native module/key was added.

Repository DTOs are bounded/whitelisted and account-bound, with no authority/private identity/contact fields in mutation input. Unknown responses/background interruption retain only a session operation handle and block repeat mutation pending explicit owner/kind-scoped reconciliation. No automatic write retry. Generation/abort guards ignore obsolete responses; participant/eligibility data clears on blur/background and before reads. Definitive failures clear stale actionable data. Published terms and agreed contributions are server-authoritative.

Validation: unit 37/37 including the real mobile client against actual SQL functions; ten final ride browser cases pass, plus eleven portal cases from the related run. Three focused pickup/recovery/narrow-dark cases pass after the visual correction. Final Back/static/export checks are recorded in TEST_REPORT below. Native Find/My trips/eligibility navigation passed. After the owner privately signed in with an approved synthetic driver, the app prepared, published and cancelled one clearly synthetic public-landmark ride; aggregate read-only audit confirms one created, one cancelled, zero open, one publication audit and one cancellation audit. No approval/identity/credential was accessed or changed by the agent. Live passenger/driver two-account booking and native completion remain untested; browser/actual-SQL coverage does not replace those tests.

Commit/push this coherent mobile task, preserve the owner's Supabase guide edits and refresh draft PR #1. Leave emulator Home and Metro 8084/web 8083 available. Next: maps/list fallback enhancements, deterministic matching/contribution estimate, then private messages/calls/notification dispatch, minimum feedback/staff operations and release validation. Retention/quota/reconciliation and physical-device/media gates remain open; not release ready.

Final RIDE-01 validation: TypeScript/lint pass. Android Hermes export .cache/export-android-rides-final-transport passes with 1,473 modules, 3.8 MB bytecode in 11.5 seconds; no new native dependency/APK required. Home/rides web pages and native Metro returned HTTP 200. Final native state is signed-in Home, with exactly one cancelled synthetic test ride and zero open test rides.

## AI-04 Fuel-share calculator - 5 December 2026

RIDE-01 is pushed as 2167d4e2d6884531cc3fd97a7de79aee34778be0. Implemented the approved D12 calculator as a focused optional screen from publication. Driver enters estimated distance, fuel efficiency, their fuel price and expected occupants including driver, bounded by offered/approved seats. Uses exact integer-cent rational arithmetic with half-up rounding. No live fuel-price lookup, road-distance claim, ML model, charge or payment. Applying a suggestion fills the contribution; it remains editable. Review displays assumptions separately, and changes to vehicle/route/seats invalidate the old estimate. Assumptions stay in session memory, not server records; passengers agree to the final published price.

Validation: unit 40/40 including three new formula/decimal/bounds scenarios; browser calculator application/editability/review passes. Native approved synthetic driver calculator returns 180.00 for 20 estimated km, 15 km/L, entered 270 PKR/L and two occupants including driver, then returns Home without submission. TypeScript/lint pass. Android export evidence follows in TEST_REPORT. No migration, provider, credential or native dependency was added. Preserve the owner Supabase guide edits. Next: eligible server-side ranking and native MapLibre/MapTiler integration. MapTiler Free setup was requested securely; keep pending while independent matching work proceeds.

AI-04 final Android JS export passed: 1,475 modules, 3.8 MB Hermes bundle, 9.0 seconds, ignored .cache/export-android-fuel-estimate. Existing native app executed the BigInt decimal calculation successfully. No new APK/dependency required.

## AI-01A Eligible recommendation backend - 5 December 2026

AI-04 is pushed/origin-verified as 6d75cc7f85a39e0b4b6447adf531a1b1a39fa3c3. Added and applied additive migration 20261205000400 after a no-conflict development preflight. search_rides and recommend_rides share one current-student/campus/driver/vehicle/departure-validity/seat boundary. Rank the whole eligible set before limiting results; stable score/departure/UUID ordering. Public pickup straight-line proximity or literal waypoint-word similarity, preferred departure and optional budget are deterministic preferences. Rating remains explicitly neutral/unavailable until feedback exists. Weights .45/.30/.15/.10; absent budget redistributes proportionally. Matching never represents safety or road travel distance. Only whitelisted display/match fields leave RPCs; private helpers and direct tables stay denied. Ordinary list fallback is preserved.

Validation: backend 163/163 (eight new formula/ranking/eligibility/coordinate/fallback-grant cases), existing unit 40/40, TypeScript/lint pass. Development metadata 5/5 and all seventeen anonymous REST boundaries pass. No hosted ride/booking/approval was created or changed. Thirteen development migrations now applied; CLI history still needs reconciliation before db push. No app/native dependency added in this slice. Owner confirmed MapTiler Free key saved locally with no billing; never print or commit it. Mobile ranking/preferences and native maps remain next, not completed by the backend. Preserve owner SUPABASE_VERIFICATION_SETUP.md edits.

## AI-01B Mobile recommendations - 5 December 2026

AI-01A is pushed/origin-verified as 6a140aee3e25d6fc6e38b7a38986e619b1d80c58. Find a ride now optionally accepts a public pickup name, preferred Pakistan time and per-seat budget. With preferences, use the protected recommendation RPC; without preferences preserve ordinary departure search. Results hide the search form behind Change search, show brief preference-fit reasons and expose the full explanation only on request. Ratings remain explicitly unavailable/neutral; match points never imply safety. DTO factors/version/reasons/score consistency are bounded and whitelisted; malformed/unavailable ranking falls back once to independently authorized ordinary search. Denial, invalid input, account mismatch and abort do not trigger fallback. No mutations are retried.

Validation: unit 42/42, including real mobile-client-to-actual-SQL ranking and availability/denial/account/abort/malformed-result boundaries. TypeScript/lint pass. Real emulator preference search against development completes without a ride/booking mutation, then returns Home. Initial browser regression: twelve of thirteen passed; new recommendation case failed because the Windows-generated test string replaced the middle dot with '?'. Fixed the test literal with a Unicode escape; focused rerun outcome below. Existing functionality and actual recommendation data had no failure in that case. No new dependency/native module, backend migration or provider secret. Native map key check: expected Android User-Agent style HTTP 200, alternate User-Agent HTTP 403; no value or URL printed.

AI-01B focused rerun passes (1/1, 26.0s), completing coverage of all thirteen ride cases across the regression and corrected-label rerun. The synthetic recommendation screenshot was inspected. Native remains Home; no additional hosted mutation or APK needed.

## MAP-01 in progress - 5 December 2026

AI-01B pushed as 452e6394aee17275df465ab0869283ce3d17977f. Owner confirmed MapTiler Free/no billing/key in ignored .env. Restricted direct style probe: expected Android User-Agent 200, alternate 403. Native MapLibre 11.5.2 + GeoJSON types 7946.0.16 installed/pinned; plugin, official unmodified 67x20 logo, optional public pin picker and manual Pakistan public-place search implemented. Optional publication pins and coordinate recommendations pass actual client/SQL tests. Landmark name edits clear old pins. Web fallback remains manual, with zero provider requests. Unit 46/46, static checks and four affected browser cases pass.

Native first build passed (17m9s); final build with removed location permissions and CMake 2/1 job pools passed (12m38s). Final x86_64 APK installed -r, preserving data. AAPT confirms no fine/coarse location or legacy/media storage-read permissions. Initial export was stopped to relieve RAM pressure; final one-worker export is running (.cache/android/maps-export-final.log). Initial live map attempt fell back: dependency deduplication left react-native-svg-transformer unable to find Expo's nested Babel transformer, breaking lazy JS chunks. scripts/svg-transformer.cjs now resolves the documented transformer from Expo's own dependency context; actual SVG and SDK JS transform regression passes. Native Metro 8084 restarted with --clear and one worker, PID recorded .cache/android/maps-metro.pid, logs maps-metro-fixed.*.log. Fresh app/bundle and live map/attribution/search/pin tests are pending; do not claim maps tested yet. .cache/android/maps-native-smoke.ps1 is synthetic/public/read-only and returns Home on success. Owner guide edits remain untouched.

Finish fresh native map smoke, one-worker export and final static/unit checks; record exact failures/fixes and native limits, update report/setup/PR, scan/stage only related files, commit/push develop immediately. Passenger/search map previews and routing remain a separate next slice, then private chat/calls/dispatch. No paid service, account approval or hosted trip mutation in this slice.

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

## CHAT-02 Mobile inbox and conversations - 5 December 2026

CHAT-01 is pushed/origin-verified as a1d1fe7c8e051ea09bb8a9d68cbf73adf1725670. Home now opens Messages without changing the three portal tabs. Trip booking cards link to protected driver/passenger conversations. Implemented bounded, bigint-safe client DTOs, virtualized history, private per-account refresh subscriptions, reconnect/missed-history fetches, foreground polling, visible-bottom unread acknowledgments, reciprocal block/unblock confirmation and closed/active-driver read-only states. Background/blur removes subscriptions, aborts requests and clears message views. Account-keyed state prevents old results crossing sessions. No message bodies or tokens are logged, broadcast or written to local storage.

Sends retain their client UUID/draft in route memory on uncertain outcomes; history reconciles committed sends, and an explicit retry reuses the exact original UUID/body. No automatic write retry. Block changes also retain their operation reference. A normal read failure clears private history/composer; known rollback errors remain readable without provider details. No new SDK, dependency, backend migration, media or push-delivery claim.

Validation: unit 54/54, chat/portal/rides browser regression 32/32 plus three additional retry/reconnect/narrow-layout checks 3/3, final TypeScript/lint and Android Hermes export pass (entry-c4bd5dec5e78e05724725c2a3fc0ed22.hbc, 4 MB). Approved M02 (9:2470) screenshot reviewed; local tokens/components and Figma spacing reused. Android real development account reaches Live updates and the genuine empty inbox over its private channel; guarded empty-inbox and synthetic 320px thread renders were inspected. Initial two browser failures were exact-name test locators omitting the unread suffix; corrected locators passed. Initial client test bridge failed to roll back an expected SQL denial before resetting role; savepoint-isolated bridge now passes actual SQL denial tests.

Owner created student2 and authorized completing its synthetic application. Existing browser had no automation connection; isolated localhost:8083 Chrome test window was opened with loopback-only debugging on 9226. Owner private sign-in requested there; never retrieve passwords/session tokens. Correct driver campus resolved from prior public synthetic trip metadata. Live second-account approval/delivery, native sender/recipient timing and physical-device validation remain pending. Keep driver signed in; retain owner setup-guide changes. Next complete live paired QA when sessions are ready and implement remaining notification/media/feedback work independently.

## CHAT-02 live paired QA and NOTIF-01 - 5 December 2026

CHAT-02 is pushed/origin-verified as d914afbe590224af616947098c774d8823dccdf9. Owner signed student2 into the isolated local browser and authorized completing its synthetic application. Submitted a fictional profile in the driver campus and five clearly watermarked test-only evidence images through the actual app. Owner separately signed in as the existing scoped reviewer and completed MFA privately. Reviewed only the exact submitted synthetic request, including all five private previews, and recorded its audited student approval through the real reviewer UI, valid through 31 December 2026. No direct SQL approval or identity-policy bypass. Student2 is a student only; no driver role was granted.

Live Android/web QA passes: driver published one zero-PKR one-seat synthetic ride; student2 requested its public pickup; Android driver accepted once. Five unique messages exchanged in both directions without manual refresh. Leaving the native conversation released its channel; an incoming message produced one unread item and was recovered when reopening. Passenger block removed the native composer while preserving history; unblock restored it. Starting the synthetic trip disabled driver initiation while confirmed passenger messaging remained available. Completion retained read-only history on both clients. Read-only SQL aggregates confirm completed ride/booking, five distinct client IDs for five messages, no unread incoming messages for either participant, no remaining pair block and zero open/in-progress synthetic rides. Physical-phone chat p95 and two-native-device measurements remain unclaimed.

NOTIF-01 added/applied migration 20261205000700: owner/current-campus paginated minimal notification RPC, expected-revision conditional acknowledgment and private bodyless booking refresh hints. A stale click cannot clear a newer message notification. Mobile Home bell opens the approved Q05 inbox; generic event titles, timestamps, unread dots, bounded earlier pages and authorized chat/trip links contain no message preview, contact or identity data. Foreground refresh/reconnect and background/blur cleanup reauthorize reads. A low-impact acknowledgment timeout does not block opening independently authorized content. Seat confirmed is role-neutral for driver and passenger recipients. Keep the three portal tabs. No FCM dispatch/media claim.

Validation: backend 185/185, unit 58/58, real PostgreSQL races 18/18, hosted notification metadata 6/6 and anonymous denials 2/2. Chat/notification/portal browser regression 21/21 passes; final focused wording/unavailable-state rerun is recorded below. TypeScript/lint and Android export pass (entry-98254ba666d949c95217b753d73202ce.hbc, 4 MB). Real native notification records, exact-version chat link, Back/Home bell navigation and minimal inbox render pass; screenshot inspected. Sixteen migrations applied; reconcile CLI history before db push.

QA corrections: new race parser initially treated an overlap result wrapper as a string, then a fresh-container run raced the temporary initdb Unix-socket server. Fixed parser and wait for final container-local TCP readiness; all eighteen actual lock races then pass. The first live audit incorrectly required read cursors to include subsequent own sends; corrected it to count unread incoming messages, matching product semantics, then both readers pass. Several native UI hierarchy reads timed out under load; fixed-state retry and ordinary Back/bell navigation passed without wiping/restarting app data. Reviewer helper resumed a freshly authorized queue after privacy expiry; no incomplete helper attempt changed another application.

Next CALL-01: prepare authorized foreground voice/video with five-minute/revocation/quota enforcement and a compatible native SDK, then FCM dispatch, feedback/minimum staff and operational/release gates. Official LiveKit free Build quotas/hard-cap and Expo setup inspected. Public LiveKit URL is not configured yet; owner asked for settings help. Ignored .cache/supabase/livekit-secrets.env template created without values; private provider sign-in/settings assistance opened in a separate browser tab. Do not print keys or add billing; do not claim media is implemented. Preserve the owner setup-guide edit.

## CALL-00 native compatibility in progress - 5 December 2026

NOTIF-01 is pushed/origin-verified as 28aa31a07920b85d11bb7ac0487ae4bf9ca9d0f0; draft PR #1 metadata is updated. Final focused notification browser checks pass 3/3. Owner is preparing LiveKit credentials in the ignored local file; no value is requested in chat. Official current peer metadata: @livekit/react-native 3.2.0 accepts livekit-client ^2.20 and WebRTC ^150.2; @livekit/react-native-expo-plugin 1.2.0 matches those packages; @config-plugins/react-native-webrtc 15.0.2 accepts Expo >=56, covering Expo 58.1.0. Native SDK feasibility build is next, independent of service keys. Keep existing chat/notification functionality; do not expose working-call controls or claim media until server authorization, acceptance, revocation, cap and actual-device checks pass. No new billing/service/agent/recording.

## CALL-00 native compatibility verified - 7 December 2026

Resumed after the PC/session stopped. The 5 December local x86_64 build completed successfully in 12m4s (542 tasks). Current pinned SDKs: LiveKit React Native 3.2.0, native WebRTC 150.2.0, Expo plugin 1.2.0, WebRTC config plugin 15.0.2 and livekit-client 2.26.2. Added lazy native-only global registration with a web no-op; registration requests no camera/microphone permission and joins no room. Keep screen sharing disabled and existing location/storage exclusions.

Owner saved keys privately and explicitly confirmed LiveKit Build/free with no billing. The ignored-file read-only room-list authentication probe succeeded without creating/joining a room. Only the public WebSocket URL was synchronized into ignored .env. Current development Supabase secret-name inspection confirms all three server variables; no values/digests were printed. No provider secret is in the client or repository.

Installed the new 130542927-byte debug APK with -r after cold-booting the existing AVD without snapshot load/save; the signed-in driver Home was retained. SHA256 AD73B474B61E9DA5603E10959189E050343E3436B2D805E0EDF96C49532270D5. AAPT confirms CAMERA/RECORD_AUDIO, no fine/coarse location, media-read or screen-share service permission. Verified previous map APK backup remains ignored for rollback. Actual Hermes/native WebRTC created and closed receive-only audio/video offers with empty ICE servers; no capture, permission prompt, media join or room was performed. Metro native SDK transforms and all 58 unit tests pass, TypeScript/lint and three focused browser regressions pass. Current Android export outcome follows. Browser 8083/native Metro 8084 are running; emulator is signed-in Home.

Local-debugger corrections: Metro correctly rejected an inspector connection without Origin. Retained its protection and sent the expected loopback Origin. Hermes returned Promise internals instead of awaiting the async evaluation, so the test helper polls only its own fixed capability booleans and never returns SDP or arbitrary app state. Native runtime smoke then passed. These were helper issues, not a relaxed application policy.

This completes SDK/build feasibility only. CALL-01 must implement accepted booking-scoped calls, online authentication, current eligibility/block checks, short-lived server-issued tokens, revocation/cleanup, five-minute and free-pilot guards before media UI is exposed. No real call, p95, negotiated HD, FCM delivery or release-readiness claim. Preserve the owner verification-guide edit.

CALL-00 current Android export passes: entry-cb0d2c201b11721c598d592d94e81d73.hbc, 6.2 MB.

## CALL-01A protected signaling foundation - 7 December 2026

CALL-00 is pushed/origin-verified as 4c8a0a3330794a1d9582b4af65929695dfc13c71. Added/applied migration 20261207000100 with booking-derived caller/recipient, voice/video invitations, recipient-only acceptance, decline/cancel/end, 20-second ring deadline, five-minute accepted-call deadline, current-state exact-retry receipts, owner operation reconciliation and bounded active/history reads. All ordinary API table access, including service_role direct access, is revoked; functions use fixed search paths. DTOs omit account IDs, room names, tokens, telephone numbers and private identity fields. Current student/original-campus rules protect reads.

Both sides must satisfy existing communication eligibility; active-driver calls are denied in both directions. Ordered profile/directory/licence/vehicle/ride/booking locks precede one pilot call mutex, preventing simultaneous calls across separate rides. Source triggers retire signaling state on block, suspension, tenant/directory/vehicle/licence loss and booking/trip changes. Terminal state queues private provider cleanup and emits empty owner refresh hints. Unblocking cannot resurrect a retired call. Sender-derived receipts prevent changed payloads or retries extending the deadline. Free-pilot limits are sixty invitations per UTC month, three new invitations per minute per caller and one thousand retained records.

The private media control is DISABLED by default and also requires a recent successful cleanup-worker heartbeat. No application role can enable it. This foundation creates no provider room or token, and does not yet disconnect a live provider session: trusted token admission and autonomous provider cleanup remain CALL-01B. Keep call initiation unavailable until that layer is verified.

Validation: full backend 197/197, existing unit 58/58, actual PostgreSQL 17.12 races 21/21 (including competing callers on distinct rides, committed block versus acceptance and exact acceptance retry); eight hosted metadata flags and six anonymous RPC denials (401) pass. Docker was stopped after the PC restart; restarted the existing engine before isolated tests. Test-owned containers were removed. Initial expiry test incorrectly inspected the first history entry after deliberately moving one call ten minutes back; corrected it to find the call ID. No production logic or guard was relaxed. Seventeen migrations are applied; reconcile CLI history before db push. No live call/p95/HD claim.

Next CALL-01B: server-only accepted-room tickets, provider token creation, authenticated cleanup worker, scheduled expiry/revocation with free-tier limits, then approved foreground incoming/outgoing UI and synthetic media integration. Existing scheduler/HTTP extensions are available but not enabled; Vault exists. Preserve owner SUPABASE_VERIFICATION_SETUP.md edits.

## CALL-01B trusted admission and scheduled cleanup - 7 December 2026

CALL-01A is pushed/origin-verified as e96b466b5f93c029bc30e7a789940c41c799da0a. Added/applied migrations 20261207000200 and 20261207000300; nineteen additive development migrations now require CLI-history reconciliation before db push. Added/deployed call-session and call-worker with online user authentication, service-only accepted-call admission tickets, bounded pseudonymous least-privilege twenty-second provider tokens, final reauthorization before returning access, exclusive cleanup leases and revision-bound acknowledgments.

Configured the available free pg_cron/pg_net/Vault integrations in the existing development project. Scheduler tick, actual worker/provider heartbeat, proof expiry and private RPC boundaries pass hosted checks. Calls remain DISABLED until the approved foreground media UI and paired integration are ready. No room token has been given to an app and no actual media/HD or release-readiness claim is made by this task.

Terminal calls trigger explicit provider revocation for both identities and room deletion; periodic retries continue twelve minutes to cover refreshed tokens. Track two-person connection and missing-peer retirement. Two concurrent calls globally and existing sixty/month invitation allowance bound pilot usage; cleanup starts thirty seconds inside the five-minute cap. Idle ticks do not invoke Edge Functions; foreground wake cannot forge worker success. Read CALLING_SETUP.md for setup, provider-outage limits and remaining acceptance.

Security review found platform-owned PUBLIC grants on the managed HTTP queue; project postgres cannot revoke its owner's grant. No queue is exposed through REST (406). Replaced permanent dispatch credentials with thirty-second opaque proofs derived from an encrypted Vault seed, rotated the seed inside the database, and verified proof/endpoint boundaries. Never describe the managed queue ACL as sealed. Neither seed nor provider credentials appeared in output or source.

Validation: full backend 221/221, client unit 58/58, three offline Deno SDK tests, both endpoint Deno type checks, TypeScript/lint and hosted admission metadata 8/8, worker flags 10/10 and public denials 16/16 pass. Real SQL race results are recorded with final validation below. Existing owner setup-guide edit remains excluded. Next CALL-02 approved incoming/outgoing/active call screens, then actual media/revocation tests and remaining FCM/feedback/staff/operational work.

CALL-01B final verification: twenty-three real PostgreSQL races pass and test-owned data is disposed. Hosted idle check passes (scheduler healthy, no recent HTTP dispatch, zero live calls, media disabled). Eleven focused admission cases pass, including global two-call limit and unattended joins. Keep the current installed APK; next is actual approved call UI, then live participant/cap/revocation tests.

## CALL-02 client integration and session closeout - 8 December 2026

CALL-01B is pushed/origin-verified as 29372dbadf8a50791693cac25a8f5d890edc7cc2. Implemented the approved centered incoming/outgoing/active voice/video interface with proportional initials, readable text, responsive short-screen layout, 48px-plus controls, contained video and hidden scroll indicators. Strict account-bound DTOs and explicit same-reference uncertain-action retry/reconciliation connect signaling and admission. Media starts only after acceptance/consent, requests native permissions, stops on background/account exit and uses a monotonic server-clock countdown with cleanup headroom. Added SDK microphone/camera/audio-output controls, reconnect and audio fallback paths; these controls still require actual paired acceptance.

Call/chat/notification consumers now share one ref-counted private owner refresh channel; one screen leaving cannot evict another's listener. Source content still reauthorizes, and all subscriptions release in the background. Added/applied client context migration 20261207000400: server clock, connection timestamp, authorized public trip context and protected setup visibility. Twenty migrations are applied; reconcile CLI history before db push.

Validation: backend 221/221, unit 67/67, final browser call/chat/notification/portal 27/27, TypeScript/lint and Android Hermes export pass (entry-fbbe511b3814b882678aae515e14139c.hbc, 6.2 MB). Hosted client metadata 6/6 and seventeen public denials pass. Approved M06/M09 metadata and M06/M05B render references inspected in the existing Figma session; 320px incoming screenshot inspected. Deno adapter tests are now explicitly excluded from mobile TypeScript/lint and remain checked separately with Deno.

Live QA limitation: owner privately signed approved Student2 into a separate localhost browser with synthetic media sources. Native emulator uses an emulated front camera and host microphone input was disabled. Published one clearly synthetic zero-PKR one-seat ride and submitted its student request through real UI. First call expired across a tool-approval boundary. A later audit showed caller cancellation before acceptance and zero issued tickets. Final attempt kept the browser connection open but stopped at voice-connected; it did not establish working voice/video and did not reach video. No native permission, HD, latency, speaker-routing or provider-removal-under-live-media pass is claimed. Cause remains to be diagnosed, not assumed.

Owner explicitly requested completing the current task and winding up. Stop further feature work for this session. Disabled call initiation through the guarded development operator script; cleanup remains active. Cancelled the synthetic ride/booking through the driver's app and returned emulator Home. Final read-only closeout audit is recorded below. Save this as client integration behind a disabled server gate, not completed live calling or release-ready work. Next session starts with that call-connection diagnosis; FCM, feedback/minimum staff, quota/retention/reconciliation, physical-device QA and signed release remain. Preserve the owner's separate verification-guide edit.

Closeout verified 8 December: media disabled; no active calls; synthetic ride and booking cancelled; all three synthetic call rooms absent from LiveKit. Native emulator is back on Home. Final bundle is entry-fbbe511b3814b882678aae515e14139c.hbc (6.2 MB). No remaining active synthetic media resource was found.

## CALL-03 initial Android permission lifecycle - 11 December 2026

The owner resumed completion after the earlier wind-up. Read-only diagnosis of the last accepted synthetic call found a callee end three seconds after acceptance and zero issued tickets. This is consistent with permission UI triggering foreground cleanup, but does not establish the sole cause of the live failure.

Initial native permission requests now have an abort-aware pending marker. During that marker, and only before any Room exists, an Android background event pauses private refresh without ending setup. Each permission grant waits for active AppState before admission/capture, with a two-second resume bound; denial, abort and timeout clear the exception. Existing rooms, normal backgrounding, account exit and unmount retain immediate capture teardown and best-effort server end. Web behavior is unchanged. Server eligibility, twenty-second unattended setup, caps and cleanup are unchanged; calling remains disabled.

Validation: eight real native-adapter tests using mocked OS permissions/AppState pass; full client unit 75/75, focused calling browser 6/6, TypeScript/lint and diff whitespace checks pass. Tests include delayed foreground return, denial, abort during the dialog/resume wait and genuine background timeout. No successful live media or physical-device result is claimed. Commit/push this correction separately from the standalone APK tooling. Next: launch-verified phone package, fresh paired voice/video and pending Firebase setup. Owner guide edit remains excluded.

## FCM-00 owner setup guide - 11 December 2026

Provided and saved complete free Firebase service-account steps in FIREBASE_SETUP.md. Owner confirmed server JSON saved, Spark/no billing and V1 enabled. Found only an accidental .json.json suffix; renamed that single file inside the existing ignored cache after checking the destination was absent. Six local checks pass: service-account type, Android/server project match, RSA private-key parsing, email/project match, fixed Google token endpoint and Android package. No key, value or digest was output or committed. No server upload, OAuth/send request, push/native dependency, Firebase provisioning, billing or production change in this task. FCM registration/dispatch/delivery remains next after the preview APK; preserve the owner Supabase guide edit.

## APK-01 standalone phone preview - 11 December 2026

CALL-03 is pushed as ff8a9f7; the Firebase guide/setup validation is pushed as 1ffc690. Completed local ARM64 standalone release-variant preview, signed only with the generated test certificate. Added reproducible Preview mode to the Windows build runner, one-worker JS bundling and fresh-JVM bounded network reads. An earlier dependency-read stall was recovered by stopping only verified task-owned Gradle client/daemon processes; caches and owner data were retained. First uncompressed package built in 9m55s but failed launch under x86 ARM translation with SoLoaderDSONotFoundError/libreactnative.so despite that library being present. Preview-only compressed/extracted native packaging fixes the observed failure; corrected incremental build passes in 4m2s (932 tasks, 34 executed).

Artifact is ignored local SathChalo-0.1.0-preview-arm64.apk, 32,911,487 bytes, SHA256 6D782E3308C5CCC6852111AA3272F607F47BB4CF06861ACB7E764E614EDE050B. Bundled code 5,085,412 bytes includes ff8a9f7. Signature, ZIP alignment, non-debuggable/test certificate, only ARM64, package/minSDK24 and no location/storage-read checks pass. Known configured LiveKit API key/secret and FCM private key are absent from the bundle. Existing certificate matched, install -r retained app data, signed-in Home/Requests/Account appear with Metro off and screenshot inspected. No physical-phone/16KB-page/media/production-release pass is claimed. Calling remains disabled and push is not yet included. Shared the real local APK link and installation steps with the owner. Source verification helper and ANDROID_PREVIEW.md preserve repeatable handoff; do not commit the APK. Next: FCM registration/dispatch/delivery and fresh paired call acceptance, remaining feedback/minimum staff/operations. Owner guide edit remains untouched.

## FCM-01 private device registry - 11 December 2026

APK tooling/handoff is pushed as cb39e48; the standalone preview is installed at signed-in Home with Metro off. Added/applied additive migration 20261211000100 to development: private RLS-protected token/control tables, owner-derived setup/register/unregister RPCs, hashed random-v4 installation proof, unique token/installation, atomic proof-bound account transfer, exact-repeat and rotation/expiry handling. A late old-account logout cannot unregister the new account. Opt-out clears the token and does not require current student approval. Registration requires current approval and a disabled-by-default operator gate. Bounds are two active and four retained devices/account, 120 pilot rows and seven-day registration expiry. No token/owner ID is exposed through the app RPC DTO; ordinary/service direct reads are denied.

Validation: backend 229/229, including eight new registry cases; actual PostgreSQL 17.12 races 26/26, including same-installation account transfer, competing claims of one token and concurrent two-device cap. Docker was initially stopped after the PC restart; started only the existing engine, reran successfully and disposed the test-owned container. Hosted preflight passed, nine deployed metadata flags and three anonymous RPC denials pass. No real device token/account registration or push was created by QA. No native dependency or app code changed in this slice. Push stays disabled. Twenty-one development migrations now require history reconciliation before db push. Next FCM-02 authenticated private dispatcher/expiry/retries/call alerts, then native FCM registration and actual delivery; calling/feedback/staff/operational gates remain. Preserve owner guide edit.

## FCM-02A server transport - 11 December 2026

FCM-01 is pushed as 6ca98a5. Added server-only FCM HTTP v1 transport using WebCrypto RS256 assertions, the messaging-only OAuth scope, fixed Google endpoints, no redirects, bounded request/response sizes/timeouts and a short-lived in-memory access-token cache. Payloads contain only a generic SathChalo update and refresh hint, private Android presentation, one collapse/tag group and pk.edu.sathchalo.app package restriction. Ordinary TTL is at most sixty seconds; urgent alerts at most fifteen. Only explicit FCM UNREGISTERED invalidates a token; ambiguous sends return retry to the future outbox worker without an immediate duplicate send. An explicit 401 may refresh authorization once. No provider payload, token or key is returned or logged.

Seven focused transport tests pass, full backend 236/236 (36.0s); final package-restriction rerun 7/7 and cached Deno 2.9.6 check/lint pass. A real fixed-endpoint OAuth-only probe accepted the supplied local credential and confirmed Android/server project association; zero FCM messages sent. Added safe repeatable npm run check:fcm-server; private output stays suppressed. This verifies authentication, not delivery or the final IAM send permission. No new dependency/migration/native change, secret upload, push send, billing or production action. Registry stays disabled. Next FCM-02B protected outbox worker/leases/retries/call-alert expiry and deployment, then native SDK/token lifecycle and live delivery. Owner guide edit remains excluded.

## WEB-01 stable localhost review recovery - 11 December 2026

FCM transport is pushed as b711c81. During fresh Student2 preparation the owner reported SSR Requiring unknown module 860. A task-owned server restart with --clear still reproduced the error with a different module ID, so a cache-only fix was insufficient. The same source renders correctly with CI=1, which disables Metro watching and matches our passing browser tests. Restarted only verified task-owned server processes; no dependency install/update, account change or app/backend/security modification. Fresh browser rendering passes with no unknown-module text; Home, sign-in and notification routes all return HTTP 200. Browser memory-only sign-in was cleared by reload, so requested private Student2 sign-in again before actual paired calls.

Added npm run web:review with a Windows wrapper, one worker, localhost-only host, optional --clear and child-process CI mode, restoring caller environment on exit. README/setup explain that source changes require a restart in this stable review mode; authoring/hot reload remains available via the existing web command. This is a tested review workaround, not proof that all Expo watch-mode invalidation is fixed. PowerShell parsing, package JSON and diff checks pass. Current standalone APK is unaffected; no native Metro required. Commit/push this coherent reported-issue fix, then resume paired call QA and protected FCM queue work. Preserve the owner guide edit.

## CALL-04A paired voice and publication evidence - 11 December 2026

Stable review recovery is pushed as 58bcf7c. Owner restored Student2 privately in the labelled browser; emulator retained the approved synthetic driver. Published one clearly synthetic tomorrow/one-seat/zero-PKR ride and Student2 requested it through normal UI. Native source was the shared standalone ARM64 preview with CALL-03; browser used fixed-source CI mode and synthetic camera/microphone. Emulator front camera is emulated and host mic input was disabled.

Real paired voice reached Connected, remote browser audio attached, browser mute/unmute and UI end passed. A video attempt reached Connected but its immediate DOM snapshot contained only one video element and no audio element, so receiving video was not counted as passed. A later scoped provider observation recorded both pseudonymous participants active and each publishing one audio and one video track across consecutive samples; this establishes publication, not decoded receiving/HD. The helper then failed: a PowerShell label-array expression yielded a character index in its diagnostic dictionary. Corrected helper and bounded response-promise handling; no app guard was weakened. One uncommitted end action was reconciled read-only (no receipt), then explicitly retried through the same-reference UI and completed with HTTP 200. No blind new operation was submitted.

Later authoritative audit found the synthetic ride completed and its pending booking expired, with both student approvals still current. This correctly removed its conversation/call eligibility and invalidated later control attempts. The actor/session responsible for trip transitions was not determined. Preserve completed history, never reset it to bypass policy. Disabled calling and verified: no active calls, fixture ride/booking closed and all four scoped test rooms absent. No recording/media image was captured, no physical/HD/p95 claim. Fresh Synthetic media draft is being prepared for remaining receiving checks. Separately review/fix passive-session background cleanup so an unconsenting viewer cannot end another device's call. FCM-02B queue/native delivery and remaining mandatory features stay open. Owner guide edit preserved.

## CALL-04B session-scoped background cleanup - 13 December 2026

Resumed after the interruption; origin/develop is unchanged and the prior controlled media gate was explicitly disabled. Fixed a reviewed client issue: only the session that requested, accepted or explicitly joined a call owns its background/unmount end request. A passive second session stops its own media/listeners without ending another device's call. Ownership is cleared before cleanup, preventing duplicate ends from overlapping web visibility/AppState events. Terminal states and new calls clear it; uncertain-action reconciliation retains consent only for active states. Server authorization, expiry, room revocation and capture teardown remain unchanged.

Validation: TypeScript/lint pass; eight calling browser cases pass (1.2m), including passive accepted-call background with no join/end and explicit join followed by failed admission/background producing exactly one end. No native dependency or backend migration changed. The shared APK still contains the earlier ff8a9f7 source; rebuild it after remaining native push integration. Decoded video/physical-device/cap/revocation acceptance remains open. Preserve the owner's SUPABASE_VERIFICATION_SETUP.md edit. Next: protected FCM outbox/worker and native registration, then feedback/minimum staff and final regression/APK. No release-ready claim.

OPS-03 (14 December): 982/982 deployed metadata contracts match the ordered
reference, including view definitions, column grants, RLS, validated constraints
and ready indexes. After a fresh audit, official CLI bookkeeping recorded all
28 already-applied versions. Read-only history confirms 28/28; no application
DDL/data was reapplied. Aggregate pilot usage is below 50%/80% thresholds.
Final synthetic PostgreSQL recovery passes 49/49 table fingerprints and retained
authorization/seat invariants. See OPERATIONS.md; older unreconciled-history
notes are superseded. Physical phone detected only as MTP; local APK transfer
is provided while pairing remains unavailable.
