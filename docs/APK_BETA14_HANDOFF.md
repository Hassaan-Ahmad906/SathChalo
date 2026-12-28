# SathChalo 0.1.0 — Academic Release handoff

GitHub display name updated on 29 December 2026 at the owner's request.
The existing tag, APK version, checksum, release notes and prerelease classification
continue to identify the verified build below; this naming update requires no rebuild.

Checked 28 December 2026 (Asia/Karachi). Published as an academic prerelease after normal [PR #6](https://github.com/Hassaan-Ahmad906/SathChalo/pull/6) merge at `c10156fbbac244ac5b1fd92ebab56d059fcdd57e`. The independent public download matches the checked file's byte count and SHA256.

## Artifact and installation

- Version **0.1.0-beta.14 / code 15**, package `pk.edu.sathchalo.app`.
- File `SathChalo-0.1.0-beta.14-arm64.apk`; **34,096,159 bytes**; ARM64, Android 7 / API 24+.
- Actual build source `41abcac2b6408ee0ca9b2d70795542f6b250fb5d`.
- SHA256 `04AA967E76F4A1805F90726B30CFFAF492A08C2410A1AC5161661E14D418ACB5`.
- Academic test certificate matches beta.13; install over the previous beta to retain data. Internet is required; Metro, Expo Go and a PC are unnecessary after installation.

[Download beta.14 APK](https://github.com/Hassaan-Ahmad906/SathChalo/releases/download/v0.1.0-beta.14/SathChalo-0.1.0-beta.14-arm64.apk) | [Release notes](https://github.com/Hassaan-Ahmad906/SathChalo/releases/tag/v0.1.0-beta.14).

## Included experience changes

Map SDK warming without hidden tile downloads; explicit My location and private current-position centering; linked search/pins and existing shared driver-controlled routing; focused chat and university-support cards with detail sheets; proportionate headings/shadows and reduced-motion-aware interactions. Android permission consent now preserves its public map picker, one-shot positioning requests foreground GPS without extra accuracy-settings prompts, and the camera waits for map readiness. Ordinary backgrounding still clears local location.

Smart commute is optional, explained and session-only: it reads at most 50 authorized completed trips only after an explicit Analyze action and suggests an editable repeated route/time. Existing matching and fuel assistance remain. No external AI model or paid inference is used.

Incoming calls and activity use distinct audible Android channels and generic server notifications requesting PRIVATE visibility. Android controls lock-screen policy and can retain inherited channel visibility; see PUSH_SETUP.md. Optional weekly local commute tips default OFF and remain separate from account alerts. OS permission, notification settings, force-stop state and network still govern delivery; no automatic background camera/microphone join is added.

The reviewed directory contains **286 universities / 497 locations**, with **285 universities / 411 locations selectable**. The official-source supplement adds eight selectable teaching sites; conditional, uncertain and field-facility entries remain inactive. Selection never grants verification or institutional endorsement.

## Validation

- **190/190 unit tests**, **398/398 backend tests**, TypeScript and lint pass.
- Clean packaged configured browser suite **170/170**; clean production public suite **18/18** plus **1/1** development-only caller preview. The production preview correctly redirects to Welcome.
- Five affected map browser assertions pass after the Android permission correction. The Windows runner needed its verified owned server stopped at teardown; its wrapper exit was nonzero, so this is assertion evidence, not a clean process exit.
- Read-only hosted schema **1,188/1,188**, migration history **39/39**, anonymous authorization boundaries and FCM server OAuth pass. OAuth validation sent zero pushes.
- Fresh synthetic recovery preserves **65 table fingerprints**, RLS/tenant/private denial, exact retries and seats, including **411 selectable locations**. The disposable container is removed.
- Full Git-history credential scan has no findings. APK signature, 16 KB alignment, standalone/non-debuggable bundle, ARM64 / API 24, permissions, four known server-credential exclusions and absence of synthetic QA configuration pass.

## Native emulator acceptance on this exact file

- Data-preserving update retains the approved synthetic driver and opens Home; the installed APK SHA256 matches the checked file exactly.
- First-use foreground permission leaves the map picker open, with no additional Google accuracy-settings prompt.
- Visually inspected native street-level centering and blue You marker at emulated Lahore GPS; it also works with Google improved accuracy OFF. These are synthetic GPS samples, not measured physical-phone accuracy.
- My location does not select a public pickup: Use this location stays disabled. Ordinary backgrounding dismisses the picker and removes its local preview.
- Account support loads the correct unpublished-contact state and keeps password inputs hidden until requested.
- Optional weekly tips default OFF, schedule one Android alarm on opt-in and remove it on opt-out; the test ends OFF.
- Actual Android activity/call/tips channels have importance4/5/3 and system sound. Lock-screen channel visibility is inherited(-1000); PRIVATE is requested by the app/server, while Android/user policy controls display.
- Native transactional alert registration and opt-out succeed; post-test aggregate confirms zero active push devices/calls and unchanged ride/booking/evidence counts. No message or call was sent.
- Google improved accuracy and app foreground-location grants are restored to OFF for renewed consent; optional tips/alerts are OFF and the existing account remains on Home.

Test-owned settings are restored and no ride, booking or approval was changed during these native checks. Emulated Lahore coordinates are synthetic, not measured phone GPS. MapLibre uses the documented hardware-GPU AVD mode; SwiftShader rendering artifacts do not establish a provider failure.

## Known limitations

Physical-phone video fit/received HD, moving GPS/two-device synchronization, device controls, weak-network and repeated latency acceptance remain deferred at the owner's request. Fresh unused-address inbox signup and private staff-MFA rehearsal need owner-controlled sessions. Emulator, browser fixtures and source checks do not replace these checks. No fresh end-to-end FCM receipt or real-phone HD claim is made for this build.

Before real university use, confirm authorized reviewers/contacts, enrollment authority, retention/recovery policy, current provider quotas and privacy approval. This is a test-signed academic beta. No billing, store release, evidence deletion, private credential publication or real identity review is authorized.
