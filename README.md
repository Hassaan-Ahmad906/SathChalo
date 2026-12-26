<img src="assets/branding/sathchalo/forward-app-icon.png" width="72" height="72" alt="SathChalo mint Forward logo">

# SathChalo

University carpooling for students across Pakistan, built by the PUCIT project team. Verified students find shared rides, approved drivers offer seats, and trip partners communicate privately.

[Design in Figma](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv) | [Project status](https://github.com/Hassaan-Ahmad906/SathChalo/blob/develop/docs/PROJECT_STATUS.md) | [Setup](https://github.com/Hassaan-Ahmad906/SathChalo/blob/develop/docs/SETUP.md) | [Test report](https://github.com/Hassaan-Ahmad906/SathChalo/blob/develop/docs/TEST_REPORT.md)

## Get the app

| Build | Availability |
| --- | --- |
| Latest checked local build | **beta.13 / code 14** - [APK, checksum and installation handoff](https://github.com/Hassaan-Ahmad906/SathChalo/blob/develop/docs/APK_BETA13_HANDOFF.md) |
| Published download | [Android beta.6 APK](https://github.com/Hassaan-Ahmad906/SathChalo/releases/download/v0.1.0-beta.6/SathChalo-0.1.0-beta.6-arm64.apk) - the earlier public version |

Current work is on `develop`; `main` retains the published academic handoff. The latest local APK includes the newer maps, staff portals and mobile polish. A local build is not a GitHub release download.

Install the ARM64 APK on Android 7 / API 24 or newer. Open it in Files and allow installation from that source if prompted. Install over the preceding beta to retain app data; the academic signing certificate matches. Internet is required. Expo Go, Metro and a PC connection are unnecessary after installation.

This is a test-signed **academic beta**. Physical-device, fresh-inbox, network and institutional acceptance limits are recorded in the [checklist](https://github.com/Hassaan-Ahmad906/SathChalo/blob/develop/docs/ACCEPTANCE.md).

## Features in develop

| Area | Included |
| --- | --- |
| Accounts | University Google sign-in, `.edu.pk` email/password signup, inbox codes and password recovery |
| Verification | Private student evidence, university review, rejection/resubmission and separate driver/licence/vehicle approval |
| Rides | Public pickup points, calendar dates, search/filter/map selection and atomic seat management |
| Maps | Integrated Android/web maps, fastest recommendations, pale route alternatives and a shared driver-controlled route after trip start |
| Live progress | Opt-in foreground location sharing with confirmed trip participants |
| Communication | Authorized private chat, notifications, discreet foreground alerts and consented voice/video calls |
| Assistance | Explained deterministic ride matching, result comparisons and editable mapped fuel-share estimates |
| Feedback and staff | Ratings, reports, blocking, campus moderation, scoped member/team controls and review fallback |
| Appearance | Light/dark/device themes, proportional logo variants, medium mobile components and reduced-motion animation |

The reviewed [university directory](https://github.com/Hassaan-Ahmad906/SathChalo/blob/develop/docs/UNIVERSITY_DIRECTORY.md) contains 286 universities and 487 campus/location records; 285 universities and 403 locations are selectable. Historical or restricted entries remain inactive. Directory inclusion does not imply institutional endorsement.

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

[Role matrix and workflow](https://github.com/Hassaan-Ahmad906/SathChalo/blob/develop/docs/STAFF_OPERATIONS.md) | [Account setup](https://github.com/Hassaan-Ahmad906/SathChalo/blob/develop/docs/ACCOUNT_SETUP_GUIDE.md) | [Staff setup](https://github.com/Hassaan-Ahmad906/SathChalo/blob/develop/docs/STAFF_SETUP.md)

## Run locally

Follow [Windows setup](https://github.com/Hassaan-Ahmad906/SathChalo/blob/develop/docs/SETUP.md) and copy `.env.example` to the ignored `.env`. Keep server credentials in provider secret storage. Never put SMTP passwords, service-role keys, FCM server JSON or LiveKit signing secrets in the app or Git.

```powershell
npm.cmd ci
npm.cmd run web:review -- -ClearCache
```

Open **http://localhost:8083**. Review mode uses a stable source snapshot; restart it after edits. Browser reload clears its memory-only sign-in session. Android stores its session securely on the device.

For Android Studio, start an AVD or connect an authorized phone, then run `npm.cmd run android:check` and `npm.cmd run android:windows`. See [Android builds](https://github.com/Hassaan-Ahmad906/SathChalo/blob/develop/docs/ANDROID_PREVIEW.md). Do not replay already-applied hosted migrations or signup activation.

## Validation

Fresh medium-layout checks passed TypeScript/lint, 3 targeted unit cases and 11 browser cases, including startup/favicon and small-screen layouts.

The last full regression passed **166 unit tests and 394 backend tests**. The mobile-polish checks have passing evidence for **34 browser scenarios across corrected runs**; the final focused run passed 14/14. Dedicated staff/route concurrency and hosted schema checks are documented in the [test report](https://github.com/Hassaan-Ahmad906/SathChalo/blob/develop/docs/TEST_REPORT.md). Fresh private staff-role, physical media, moving-GPS and network/performance acceptance remains separate.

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

[Authentication and email templates](https://github.com/Hassaan-Ahmad906/SathChalo/blob/develop/docs/AUTH_EMAIL_TEMPLATES.md) | [Map workflow and limits](https://github.com/Hassaan-Ahmad906/SathChalo/blob/develop/docs/LIVE_MAPS.md) | [Architecture](https://github.com/Hassaan-Ahmad906/SathChalo/blob/develop/docs/ARCHITECTURE.md) | [Operations](https://github.com/Hassaan-Ahmad906/SathChalo/blob/develop/docs/OPERATIONS.md) | [Decisions](https://github.com/Hassaan-Ahmad906/SathChalo/blob/develop/docs/DECISIONS.md)

## Project team

Abdul Wahab Qaisar | Hassaan Ahmad | Muhammad Huzaifa

Punjab University College of Information Technology (PUCIT)
