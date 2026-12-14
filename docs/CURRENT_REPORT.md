# SathChalo current development report

Updated 14 December 2026 (Asia/Karachi). This is an internal Android preview,
not a release-ready application. [ACCEPTANCE.md](ACCEPTANCE.md) maps V4
T01–T27 to actual evidence and remaining live/physical checks.

| Area | Implemented / evidence | Remaining acceptance |
| --- | --- | --- |
| Account/UI | Approved portal, readable spacing, icon appearance, light/dark/system, provisioned fallback and native secure restoration | Final physical-device/account regression; Google OAuth is not configured |
| Verification | Encrypted private student and separate driver/vehicle applications; signed-TOTP scoped review; synthetic native approval | Broader renewal/revocation and new staff screens on an actual device |
| Rides | Public landmarks/pins, hard origin/time/seat/price/rating/distance filters, atomic bookings, retries and trip lifecycle/history | Final native filter and physical-device regression |
| Matching/maps | Eligible deterministic ranking, actual rating aggregates, explanations, fuel calculator and Free native maps/list fallback | Final native feedback integration; no road routing/live GPS claim |
| Chat/inbox | Private messages, unread/reconnect/block/history; actual native/web exchange | Physical delivery/latency measurements |
| Push | Bounded dispatcher, native opt-in/lifecycle; actual FCM send, background OS receipt, generic content and authenticated inbox-only tap | Denial, native opt-out UI/rotation/logout and physical checks; backend registration was revoked by opt-out |
| Calls | Phone/browser reception; native/browser automatic 270-second cutoff; actual authenticated live block revokes both clients/provider room and is explicitly restored without resurrecting media | Remaining physical controls/permission/weak-network measurements and broader staff revocation; no HD/p95 claim |
| Feedback/staff | Ratings/reports, scoped moderation/appeals, suppressed campus summaries and staff/audit workspaces deployed | Live signed staff and final native integration |
| Operations | Synthetic PostgreSQL export/restore; private 30-day evidence worker, holds, bounded proofs/leases and pause guard deployed | Deletion disabled; approved operational policy, quota/history and provider/binary recovery acceptance |

Latest completed full regression: **294/294 backend**, **103/103 client**.
CALL-08 corrects audio fallback to stop remote video and preserve a connected
room in place. Three policy/hook regressions and all ten call browser cases
pass, along with TypeScript/lint. Both Android emulator permission denials
show safe Permission needed states; original OS grants/flags are restored.
Driver seat acceptance and Student2 Seat confirmed pass. New APK fallback and
combined trip/feedback checks follow; the artifact below precedes CALL-08.
All **9/9 focused retention SQL/HTTP** cases
and **38/38 combined actual PostgreSQL races** pass. TypeScript, lint and Deno
checks pass. All **10/10 call UI** cases pass after fixing recovery from a
temporary call-availability read failure.
Staff: all 24 distinct affected UI scenarios pass across initial/focused rerun;
ten hosted metadata and nine public denials pass. Discovery: all 20 ride UI
scenarios, five SQL/two actual-client cases, five hosted metadata and anonymous
denial pass. Hosted retention: ten metadata and six public denials pass.
Dry run: zero due, held and completed requests; no hosted file was deleted.

All **28 applied development migrations are now recorded** after a fresh
982-contract deployed schema audit; no application DDL was reapplied. Read-only
history verification matches 28/28. See OPERATIONS.md. The FCM credential remains server-only.
Firebase Spark/no billing, MapTiler Free and LiveKit Build/free were confirmed.
No paid upgrade or new real staff privilege assignment was made.

Current APK: SathChalo-0.1.0-preview-arm64.apk, **33,620,057 bytes**. SHA256:
5FAB03FAD6E3A8ED02200B4B47BCE3D04CE7E8B182C1E73D5AC8EF75689391FE.
Source c197b98 includes AUTH-07, feedback, staff, filters and call/push recovery.
Build 1m37s,
signature/alignment/known-secret checks and matching-certificate install-r pass.
Existing sign-in/data were preserved. See ANDROID_PREVIEW.md.
The latest APK is installed on the emulator with signed-in driver Home restored
and data retained. The owner's Redmi still has the prior C7BE911A preview;
phone update to this AUTH-07 artifact remains to be confirmed.

Live QA: Student2 and the native driver produced a genuine booking push; generic
OS receipt/tap passed. Two successful receipts now exist for this booking
(including a later call alert); active registrations became zero after opt-out.
The helper did not confirm its final UI state. Video explicitly ended after
46 seconds; receiving video failed. Codec/EGL flags are diagnostic leads, not
a proven cause. Software graphics required recovery of Android Launcher.
Later automated retries did not produce new video acceptance. A physical USB
phone initially exposed only file transfer, and wireless pairing was unavailable.
The owner has now installed the verified APK over a temporary APK-only Wi-Fi
link and confirms signed-in driver Home on the Redmi Note 13. Physical media
acceptance is now partially demonstrated: the browser decoded 46 video frames
received from Redmi at 360 x 640, with remote audio playable and zero packet
loss in that short sample. Browser mute/unmute and caller end passed; both
provider identities connected, two tickets were issued, and the accepted-to-end
interval was 17 seconds. No active call or scoped room remained afterward.
This is one phone/browser trial, not two-Android-device, HD or p95 evidence.
The owner confirms phone-side video, but reports no PC audio in that initial
sample. A later voice call connected for about two minutes; its known-tone
listening sample was missed and the callee ended it before the automatic cap.
Those earlier results alone do not prove phone audio or the live cap. Final
owner-initiated voice trial now has two issued tickets and both provider
participants connected; the owner confirms hearing the steady PC test tone.
This completes phone audio reception for the controlled sample. The receiving
helper missed its intended timing window, so no exact 20-second sample duration
is claimed. Authoritative accepted-to-end was 10 seconds, ended by the PC callee.
The automatic cutoff is now measured on the native emulator/browser pair:
263 seconds from connected UI / 270 seconds from server acceptance, with
backend reason `limit`, two issued tickets and provider-room cleanup. This
confirms the existing thirty-second headroom inside the five-minute maximum;
the physical-phone cutoff itself is not separately measured.
Final cleanup confirms zero active calls and all ten fixture rooms absent.
The owner's fresh open ride/pending booking remains for controlled pilot QA.

Provider-admission robustness: four-second room-creation timeout now deployed
to development, retaining the 1.5-second cleanup budget, twenty-second tickets
and all reauthorization/call limits. A 1.9-second offline response failed before
and passes after the change; four adapter and thirteen HTTP cases plus Deno
check/lint pass. A read-only local provider sample timed out once in four at
1.5 seconds; four four-second requests succeeded. This is a timing lead, not a
claim that every earlier 503 had the same cause. Current APK is unchanged.
The suspected busy guard
was not reproduced: its new background/exact-retry regression passes on the
existing implementation. A separate first-availability-read failure was then
reproduced and fixed, with a failing-before/passing-after test. Only availability
reads recover automatically; invitations and capture require explicit consent.

Stable localhost:8083 returned HTTP 200 without module/resolution errors.
Keep its non-watching review server running during owner tests. Browser auth
is memory-only. Calls/push remain enabled for the owner's controlled synthetic
pilot testing and must be disabled outside it. Evidence deletion remains
disabled independently. Final inventory has zero active calls/push devices;
8 rides, 5 bookings and storage/database usage remain below budget thresholds.

Final dependency audit: six moderate SVG dependency/tooling entries, zero high
or critical; no forced incompatible upgrade. Only trusted bundled SVG artwork
is used. The full-history credential scan's recovery-prose finding was reviewed
against the actual historical lines and excluded by its exact fingerprint;
no path-wide exclusion or credential was added. The all-ref scan covers 77
commits with zero findings; see TEST_REPORT.md.

Next: device/media and notification acceptance, final
security/regression and demo handoff. Preserve the owner's unrelated
SUPABASE_VERIFICATION_SETUP.md edit. No stretch features or paid services.
