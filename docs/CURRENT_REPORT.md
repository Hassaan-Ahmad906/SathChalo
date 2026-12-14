# SathChalo current development report

Updated 14 December 2026 (Asia/Karachi). Approved MVP features are implemented;
this is an internal Android preview. Final device/performance and operational
acceptance remain. See [acceptance matrix](ACCEPTANCE.md) and [test report](TEST_REPORT.md).

Latest CALL-09 fixes denied-attempt audio cleanup, stalled setup cancellation
and Android denied-dialog foreground ordering. Full client 110/110, focused
media 17/17, call browser 10/10 and static checks pass. Native hard-filter and
dark/light visual checks pass, System restored. Phone APK rebuilt and verified; architecture-matched
emulator acceptance is in progress. Private reviewer/Student2 sign-ins
are pending in reopened labelled tabs. No server gates were relaxed.

| Area | Implemented and observed | Remaining acceptance |
| --- | --- | --- |
| Account/UI | Home portal, approved spacing, light/dark/system, secure restoration and refresh/logout fix | Final phone regression; Google OAuth unconfigured, provisioned fallback available |
| Verification | Private encrypted student evidence, separate driver/vehicle approval, signed-TOTP scoped review; synthetic native approval | Broader renewal/revocation and final phone review |
| Rides/maps/matching | Public landmarks/pins, hard filters, eligible explainable ranking/fuel estimate, atomic booking and trip history | Final native filters/feedback integration; no routing/live-GPS claim |
| Chat | Authorized private messages, unread/reconnect/block/history; actual Android/browser exchange, driving/closed read-only states | Repeated physical delivery/reconnect measurements |
| Push | Actual FCM background receipt and authenticated generic tap; Android denial preserves inbox; native opt-in/opt-out pass | Physical rotation/logout and quota-outage regression |
| Calls | Phone/browser reception, native 270-second cap, live block revocation, safe AVD denials; true audio-only subscription and in-place switch | New-APK denied-camera fallback remains inconclusive; actual phone routing/permissions/weak-network and repeated HD/setup measurements |
| Feedback/staff | Ratings/reports, moderation/appeals, suppressed campus summaries and staff/audit workspaces | Final live reviewer moderation/summary check needs private reviewer sign-in |
| Operations | Synthetic recovery; deployed private 30-day evidence worker/holds/leases/pause guard, deletion disabled | Institutional policy, provider quota dashboards and hosted Auth/Vault/Storage-binary recovery |

## Current APK

`SathChalo-0.1.0-preview-arm64.apk`, **33,622,389 bytes**. SHA256:

```text
A20AF1BDD6D7D7CF6622BBF0A428DD5F41F3640C42D63E7F43D1320811404969
```

Source **e840fe0** includes AUTH-07/CALL-08/CALL-09, feedback, staff, filters and
call/push recovery. Build **1m41s**, 933 tasks / 25 executed. Signature,
16 KB alignment and three configured server-credential absence checks pass.
Same certificate as the preceding preview is verified; install over it to
preserve data. New matching-ABI emulator acceptance is in progress. Generated
test certificate only.
The owner's Redmi has the earlier C7BE911A preview; update it with this APK.
See [ANDROID_PREVIEW.md](ANDROID_PREVIEW.md).

## Completed checks

- Full client **110/110**, focused media **17/17**, call browser **10/10** and
  TypeScript/lint pass. Latest call browser run takes 1.7 minutes with the
  emulator closed; earlier failed runs remain recorded in TEST_REPORT.md.
- Previously completed backend **294/294**, actual PostgreSQL races **38/38**,
  four offline media-adapter cases and affected staff/ride/feedback suites are
  recorded. CALL-08 changes no backend code.
- Hosted schema **982/982** contracts and **28/28** migration versions match;
  no DDL replay. Synthetic recovery preserves 49 identical tables.
- Fresh journey: Android driver accepts Student2, starts and completes the trip;
  passenger sees Seat confirmed then Completed in History. Driver chat/calls are
  disabled during the trip. One 5-star rating and clearly labelled synthetic
  private report are saved. Read-only audit confirms completed ride/booking,
  one matching rating and exact report. Completed native chat is read-only.
- Android notification denial retains inbox and shows settings guidance. Native
  opt-in then opt-out passes without sending another alert; active devices zero.
  Original camera/microphone/notification grants and UI flags restored, stay-awake
  setting restored to 1, host mic off. Driver Home left open.
- Inventory: 3 accounts, 2 profiles, 8 retained rides, 5 bookings, 14 evidence
  objects / 281,091 bytes, database 18,970,291 bytes; zero active calls and push
  registrations. All **24** fixture provider rooms absent. Latest trip completed.
- Media allowance **32/60 invitations** this UTC month: 50% review reached, below
  80% pause. No more optional calls planned; provider usage dashboards still needed.

## Media evidence and limits

Actual Redmi/browser sample received 46 decoded frames at **360 x 640**, playable
audio and zero packet loss. PC mute/unmute/end and provider cleanup pass. Owner
confirms phone-side video and later hearing the PC tone in a connected voice
trial. This is one phone/browser pair, not two physical Android devices, HD or p95.

Native emulator/browser cutoff occurs **270 seconds after acceptance** (263 from
connected UI), reason limit, two tickets and cleanup. A client end receipt also
exists; no worker-only claim. Authenticated block revokes both clients/provider
room; explicit unblock does not resurrect media. It used a programmatic event on
an existing chat control beneath the modal, not a reachable physical call control.

Both AVD media denials show Permission needed without capture. Final new-APK
camera-to-audio trial connected both provider identities/tickets but ended after
28 seconds before native connected UI was confirmed. It is unresolved acceptance,
not a passed fallback or proven root cause. Three policy/hook regressions cover
no incoming video, microphone-only retry and no room replacement during a live
switch. Actual phone weak-network/fallback and routing remain separate.

## Handoff controls

Stable review: **http://localhost:8083**; web auth is memory-only. Supabase Free,
MapTiler Free, LiveKit Build and Firebase Spark/no billing confirmed. No new cost,
role or production operation. Calls/push enabled only for owner-controlled
synthetic pilot testing; disable outside it. Evidence deletion stays disabled.

Full-history scan at **13f925a: 84 commits, zero leaks** with existing exact
reviewed prose fingerprints; staged source/docs scans also pass. Dependency audit:
six moderate SVG/tooling advisories, zero high/critical. Trusted bundled SVG only;
no incompatible forced upgrade.

Completed tasks are committed/pushed to `develop`; `main` unchanged, PR #1 draft.
Verified remote develop at 13f925a; main remains 254408e. The draft PR description
has been updated with this APK, tests and remaining acceptance.
Preserve the unrelated owner edit in `docs/SUPABASE_VERIFICATION_SETUP.md`.
Finish live reviewer and remaining physical/performance/operational acceptance
before approving a release.
