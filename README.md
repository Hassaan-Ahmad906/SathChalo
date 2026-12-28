<img src="assets/branding/sathchalo/forward-app-icon.png" width="72" height="72" alt="SathChalo mint Forward logo">

# SathChalo

University carpooling for students across Pakistan, built by the PUCIT project team. Verified students find shared rides, approved drivers offer seats, and trip partners communicate privately.

[Design in Figma](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv) | [Project status](https://github.com/Hassaan-Ahmad906/SathChalo/blob/main/docs/PROJECT_STATUS.md) | [Setup](https://github.com/Hassaan-Ahmad906/SathChalo/blob/main/docs/SETUP.md) | [Test report](https://github.com/Hassaan-Ahmad906/SathChalo/blob/main/docs/TEST_REPORT.md)

## Get the app

| Build | Availability |
| --- | --- |
| Current academic beta | [Download beta.14 APK](https://github.com/Hassaan-Ahmad906/SathChalo/releases/download/v0.1.0-beta.14/SathChalo-0.1.0-beta.14-arm64.apk) - version 0.1.0-beta.14 / code 15 |
| Artifact details | [Checksum, source and installation handoff](https://github.com/Hassaan-Ahmad906/SathChalo/blob/main/docs/APK_BETA14_HANDOFF.md) |

The complete application and final documentation are on `main`; `develop` is synchronized through normal merges. The [academic release](https://github.com/Hassaan-Ahmad906/SathChalo/releases/tag/v0.1.0-beta.14) includes integrated maps, scoped staff portals and the approved medium mobile design. Earlier releases remain available.

Install the ARM64 APK on Android 7 / API 24 or newer. Open it in Files and allow installation from that source if prompted. Install over the preceding beta to retain app data; the academic signing certificate matches. Internet is required. Expo Go, Metro and a PC connection are unnecessary after installation.

This is a test-signed **academic beta**. Physical-device, fresh-inbox, private-MFA, network and institutional acceptance limits are recorded in the [checklist](https://github.com/Hassaan-Ahmad906/SathChalo/blob/main/docs/ACCEPTANCE.md).

## Features

| Area | Included |
| --- | --- |
| Accounts | University Google sign-in, `.edu.pk` email/password signup, inbox codes and password recovery |
| Verification | Private student evidence, university review, rejection/resubmission and separate driver/licence/vehicle approval |
| Rides | Public pickup points, calendar dates, search/filter/map selection and atomic seat management |
| Maps | Warm map SDKs, private current-position centering, linked search/pins, fastest recommendations, pale alternatives and a shared driver-controlled route |
| Live progress | Opt-in foreground location sharing with confirmed trip participants |
| Communication | Focused private chat, distinct Android call/activity alerts, discreet foreground banners, optional weekly tips and consented voice/video calls |
| Assistance | Explained matching, result comparisons, editable fuel estimates and optional session-only Smart commute from completed trips |
| Feedback and staff | Ratings, reports, blocking, campus moderation, scoped member/team controls and review fallback |
| Appearance | Light/dark/device themes, proportional logo variants, medium mobile components and reduced-motion animation |

The reviewed [university directory](https://github.com/Hassaan-Ahmad906/SathChalo/blob/main/docs/UNIVERSITY_DIRECTORY.md) contains 286 universities and 497 campus/location records; 285 universities and 411 locations are selectable. Historical or restricted entries remain inactive. Directory inclusion does not imply institutional endorsement.

## How verification and rides work

1. Choose a university and campus, then create an account using Google or an email ending in `.edu.pk`. Email signup requires the inbox confirmation code.
2. Sign-in opens Home immediately. Requests and Account remain available while verification is pending; authentication alone grants no ride or staff privileges.
3. Submit the student application under Requests. Authorized staff review enrollment and private evidence against university records. Rejections can be corrected and resubmitted.
4. Current student approval enables eligible passenger features. Offering rides requires separate current driver and vehicle approvals.
5. A passenger requests a seat; the driver accepts it through atomic capacity checks. Confirmed partners can communicate, follow the shared trip and leave eligible feedback after completion.

University email verifies inbox ownership and eligibility, not enrollment. CNIC/address/licence evidence is private and never shared with other riders. Expiry, restriction and revocation are enforced on the backend.

## Staff and university support

| Role | Scope |
| --- | --- |
| University reviewer (`university_admin`) | Reviews assigned-campus applications, handles reports/appeals and publishes work contact details |
| Campus coordinator (`coordinator`) | Manages coverage, reviewers, member/driver profiles and moderation in assigned campuses; reviews applications when no eligible reviewer covers the applicant |
| System administrator (`system_admin`) | Manages cross-university coverage and campus staff, member access and audit; reviews when neither campus role covers the applicant |

Privileged actions require current server-side scope and confirmed authenticator MFA. Staff cannot self-review. Removing access preserves history and does not renew expired approval. An authorized operator provisions the first administrator; users cannot choose or grant staff roles.

Students use **Requests > Contact university team** or **Account support**. These show published reviewer/coordinator/platform contacts; account login addresses are never automatically published. If no contact is configured, the app says so. **My ride profile** shows the user's own ratings, vehicles and trip activity without staff controls.

[Role matrix and workflow](https://github.com/Hassaan-Ahmad906/SathChalo/blob/main/docs/STAFF_OPERATIONS.md) | [Account setup](https://github.com/Hassaan-Ahmad906/SathChalo/blob/main/docs/ACCOUNT_SETUP_GUIDE.md) | [Staff setup](https://github.com/Hassaan-Ahmad906/SathChalo/blob/main/docs/STAFF_SETUP.md)

## Run locally

Follow [Windows setup](https://github.com/Hassaan-Ahmad906/SathChalo/blob/main/docs/SETUP.md) and copy `.env.example` to the ignored `.env`. Keep server credentials in provider secret storage. Never put SMTP passwords, service-role keys, FCM server JSON or LiveKit signing secrets in the app or Git.

```powershell
npm.cmd ci
npm.cmd run web:review -- -ClearCache
```

Open **http://localhost:8083**. Review mode uses a stable source snapshot; restart it after edits. Browser reload clears its memory-only sign-in session. Android stores its session securely on the device.

For Android Studio, start an AVD or connect an authorized phone, then run `npm.cmd run android:check` and `npm.cmd run android:windows`. See [Android builds](https://github.com/Hassaan-Ahmad906/SathChalo/blob/main/docs/ANDROID_PREVIEW.md). Do not replay already-applied hosted migrations or signup activation.

## Validation

Final checks pass **190 unit tests, 398 backend tests, TypeScript and lint**. The clean configured browser run passes **170/170**; production public **18/18** and development-only caller preview **1/1** pass separately. Five affected map assertions pass after the Android permission fix; Windows runner teardown needed scoped cleanup, as documented. Hosted schema/history match **1,188 contracts / 39 migrations**; synthetic recovery preserves **65 table fingerprints** and access controls. Exact APK signature, 16 KB alignment, permissions, credential exclusions and retained-session emulator checks pass.

Phone testing is **deferred at the owner's request**. Fresh private inbox/MFA, physical media, moving GPS, network/performance and institutional acceptance remain separate; see the [final handoff](https://github.com/Hassaan-Ahmad906/SathChalo/blob/main/docs/FINAL_HANDOFF.md) and [test report](https://github.com/Hassaan-Ahmad906/SathChalo/blob/main/docs/TEST_REPORT.md).

```powershell
npm.cmd run typecheck
npm.cmd run lint
node --test --test-concurrency=2 tests/unit/*.test.cjs
node --test --test-concurrency=2 supabase/tests/*.test.mjs
npm.cmd run test:ui
npm.cmd run test:auth
```

Run browser suites sequentially. Tests use synthetic providers/accounts and isolated fixtures; never use real identity documents for demonstrations.

## Technology and operating scope

React Native / TypeScript / Expo; Supabase Auth, PostgreSQL, private Storage, Realtime and Edge Functions; MapLibre with free map/directions services; LiveKit; FCM. Matching and fuel assistance use deterministic rules rather than a paid AI model.

Retain free plans without billing and the pilot caps of 30 accounts, 50 rides and 100 bookings. Calls are limited to five minutes and are not recorded. Payments, background navigation/tracking, recurring rides, behavioral personalization, profile-photo upload and store publication remain outside this MVP. Evidence deletion stays disabled pending policy approval.

[Authentication and email templates](https://github.com/Hassaan-Ahmad906/SathChalo/blob/main/docs/AUTH_EMAIL_TEMPLATES.md) | [Map workflow and limits](https://github.com/Hassaan-Ahmad906/SathChalo/blob/main/docs/LIVE_MAPS.md) | [Architecture](https://github.com/Hassaan-Ahmad906/SathChalo/blob/main/docs/ARCHITECTURE.md) | [Operations](https://github.com/Hassaan-Ahmad906/SathChalo/blob/main/docs/OPERATIONS.md) | [Decisions](https://github.com/Hassaan-Ahmad906/SathChalo/blob/main/docs/DECISIONS.md)

## Project team

Abdul Wahab Qaisar | Hassaan Ahmad | Muhammad Huzaifa

Punjab University College of Information Technology (PUCIT)
