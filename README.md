<img src="assets/branding/sathchalo/app-icon.png" width="80" height="80" alt="SathChalo logo">

# SathChalo

University carpooling for students across Pakistan. Built by the PUCIT project team, SathChalo combines verified student accounts, separately approved drivers and vehicles, shared rides, private messaging and foreground voice/video calls.

**[Download Android beta.6](https://github.com/Hassaan-Ahmad906/SathChalo/releases/download/v0.1.0-beta.6/SathChalo-0.1.0-beta.6-arm64.apk)** · [APK checks and installation](docs/APK_BETA6_HANDOFF.md) · [Figma design](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv)

This is an **academic beta**. The MVP is implemented; remaining fresh-account email, physical-device, network/performance and institutional acceptance is recorded in the [acceptance checklist](docs/ACCEPTANCE.md). `main` is the academic project handoff branch; ongoing changes use `develop` and pull requests into `main`.

## Install the app

Download `SathChalo-0.1.0-beta.6-arm64.apk` to an ARM64 Android phone running Android 7/API 24 or newer. Open it with the phone's Files app and allow installation from that source if prompted. Install over the preceding beta to retain app data; the signing certificate matches. Internet is required. Metro, Expo Go and a connection to this PC are unnecessary.

The APK is a non-debuggable release build signed with a generated test certificate for academic testing. See the [handoff](docs/APK_BETA6_HANDOFF.md) for its checksum, verified source and testing limits.

## What the app includes

**Map upgrade on `develop`:** embedded Android/web maps, public start/destination
pins, linked search/map selection, a fastest recommendation with pale alternatives,
driver-only route choices and synchronized started-trip routes. Opt-in foreground
locations show shared trip progress for confirmed participants. See [map workflow, privacy and free limits](docs/LIVE_MAPS.md).
The latest checked local build is [beta.12/code13](docs/APK_BETA12_HANDOFF.md).
It adds adaptive call video, discreet foreground alerts, commute insights and
mapped fuel assistance alongside the expanded staff portals below; the published beta.6 retains
its earlier map/staff behavior. Physical two-device GPS
acceptance remains open.

| Area | Functionality |
| --- | --- |
| Accounts | University Google sign-in, `.edu.pk` email/password signup, inbox confirmation codes, password recovery and secure native sessions |
| Universities | Searchable university/campus selection using the reviewed Pakistan directory; selection grants no approval or staff role |
| Verification | Private student identity/address evidence, campus review, rejection/resubmission and separate licence/vehicle approval |
| Rides | Publish, find and filter rides; calendar date selection; maps and public landmarks; explained matching and editable contribution estimates |
| Bookings | Driver decisions, atomic seat allocation, cancellations, trip start/completion and history |
| Communication | Authorized private chat, unread/history recovery, notifications and bounded foreground voice/video calls |
| Feedback | Completed-trip ratings, reports, blocking and campus moderation/appeals |
| Staff | University/campus coverage alerts, reviewer?coordinator?administrator fallback, scoped member profiles, reviewer delegation, restrictions, analytics and audit |
| Appearance | Light, dark and device themes, accessible mobile controls and approved branding |

The reviewed [directory](docs/UNIVERSITY_DIRECTORY.md) contains 286 universities and 487 campus/location records; 285 universities and 403 locations are selectable. Restricted, historical, conditional and study-centre entries remain inactive. Directory inclusion does not imply institutional participation.

## Student and driver workflow

1. **Create an account:** Choose a university and campus, then use Google or university email ending in `.edu.pk`. Email signup requires its inbox code. Existing users choose **I have an account**; provisioned staff/test accounts retain password access.
2. **Enter Home:** Basic sign-in opens the portal immediately. Home, Requests and Account remain available while verification is pending. Authentication alone grants no ride, driver or staff authority.
3. **Apply under Requests:** Complete the student profile, private identity/address details, required evidence and consent. The campus reviewer checks enrollment and documents against authorized university records. If no eligible reviewer is assigned, the campus coordinator handles it; if neither covers the applicant, the system administrator handles it. Each uses the same evidence and manual approval checks.
4. **Use approved features:** Current student approval permits eligible ride discovery and passenger bookings. To offer rides, submit a separate driver/licence/vehicle application and obtain its approval.
5. **Complete a shared trip:** A driver publishes public pickup points, departure, seats and the agreed PKR contribution. A passenger requests a seat; acceptance updates capacity atomically. Eligible participants can communicate, complete the trip and leave feedback.

University email confirms account eligibility and inbox ownership; it does not establish enrollment or driver approval. CNIC/address/licence evidence stays private and is not shared with other passengers or drivers. Format checks do not authenticate documents or access a government registry. Expired, revoked or suspended approval restricts protected actions on the backend.

## Staff roles and verification support

There are three staff role types. A campus can appoint multiple staff members; a student cannot select or grant themselves a staff role.

| Role | Responsibility and boundary |
| --- | --- |
| University reviewer (`university_admin`) | Reviews campus student/driver/vehicle applications, handles reports/appeals and scoped member restrictions, and publishes work contacts. Cannot self-review. |
| Campus coordinator (`coordinator`) | Manages assigned-campus coverage, member/driver profiles, feedback, moderation and aggregates; appoints/removes reviewers. Reviews applications only when no eligible reviewer covers the applicant. Cannot appoint coordinators or access other campuses. |
| System administrator (`system_admin`) | Sees cross-university coverage, manages reviewer/coordinator assignments and member access, and audits activity. Reviews applications when neither campus role covers the applicant. |

An authorized operator establishes the first system administrator; the university nominates trusted campus staff. Assignments can expire or be revoked. Every privileged endpoint requires confirmed TOTP MFA and current backend scope. Access removal preserves audit and trip records; it does not delete identities or auto-renew approvals. See the [complete staff workflow and permission matrix](docs/STAFF_OPERATIONS.md), [account setup](docs/ACCOUNT_SETUP_GUIDE.md), [staff setup](docs/STAFF_SETUP.md) and [staff workflows](docs/STAFF_WORKFLOWS_SETUP.md).

Staff publish official work contact details under **Staff workspace → Reviewer contact / Support contact**. Students use **Requests ? Contact university team** or **Account support**, with reviewer/coordinator labels and email/dialer actions where configured. Platform contact appears for administrator fallback. **My ride profile** shows each student/driver their own ratings, vehicles and trip counts without staff controls. Account login emails are never automatically published. If no reviewer contact is available, the app says so rather than inventing a contact.

## Password recovery and email templates

Use **Sign in → Forgot password?** to request a numeric inbox code and set a new SathChalo password. An account created with Google can set a SathChalo password this way; its Google password is unchanged and Google sign-in remains available.

Email signup is enabled after owner-approved SMTP/template setup. The owner confirms live PC reset-code delivery, password update and new-password sign-in. Fresh unused-address signup and physical-phone OTP acceptance remain open. Complete copy-ready subjects/HTML and exact dashboard steps are in [email templates](docs/AUTH_EMAIL_TEMPLATES.md) and the [authentication audit](docs/AUTH_AUDIT.md).

## Run locally

Follow [Windows setup](docs/SETUP.md) and configure the ignored `.env` from `.env.example`. Keep server credentials in provider secret storage; never put SMTP passwords, service-role keys, FCM server JSON or LiveKit signing secrets in the app or Git.

```powershell
npm.cmd ci
npm.cmd run web:review -- -ClearCache
```

Open **http://localhost:8083**. Review mode does not watch source changes; restart it after edits. Browser reload clears its memory-only sign-in session. Android uses secure native session storage.

For Android Studio, start an AVD or connect an authorized device, then run `npm.cmd run android:check` and `npm.cmd run android:windows`. Follow the [Android build guide](docs/ANDROID_PREVIEW.md) for standalone APKs. Hosted backend setup is documented separately; do not replay existing migrations or signup activation.

## Validation

Current staff and map checks are summarized below. Private-role and physical-device acceptance remains separate.

| Check | Recorded result |
| --- | --- |
| Unit / backend | Final full suites: 159/159 and 394/394 |
| Staff browser scenarios | 29 unique scenarios have passing evidence across an initial 25/26 run and corrected follow-ups; final coverage screens also pass |
| Staff concurrency | Seven real independent PostgreSQL races passed, including fallback assignment and restriction/seat handling |
| Live staff boundaries | 14 anonymous RPC denials and three endpoint denial cases passed |
| Deployment agreement | 1,188/1,188 schema contracts and 39/39 migration versions match |
| Static checks | TypeScript, lint, four Deno staff entrypoints and staged credential scans pass |
| APK | Published beta.6 remains available; the checked local build is linked above |

Earlier ride, communication and 133-scenario PC evidence remains in the [test report](docs/TEST_REPORT.md). Fresh private staff-role, moving-phone, inbox and network/media acceptance is recorded in the [checklist](docs/ACCEPTANCE.md).

```powershell
npm.cmd run typecheck
npm.cmd run lint
npm.cmd run test:unit
npm.cmd run test:db
npm.cmd run test:ui
npm.cmd run test:auth
```

Run browser suites sequentially to avoid shared-output collisions. Tests use synthetic accounts/providers and isolated fixtures. Never use real identity documents in demonstrations or tests.

## Technology and operating scope

React Native, TypeScript and Expo; Supabase Auth/PostgreSQL/private Storage/Realtime/Edge Functions; MapLibre/MapTiler; LiveKit; and FCM. Matching and contribution estimates use deterministic TypeScript rather than a paid AI service.

Keep the existing free plans without billing and the pilot limits of 30 accounts, 50 rides and 100 bookings. Calls are capped at five minutes and are not recorded. Payments, background tracking/navigation, recurring rides, personalization, profile-photo upload and store publication are outside this MVP. Evidence deletion stays disabled pending policy approval. University enrollment authority, official reviewer contacts, retention/recovery policy and provider quota review are required before real deployment.

## Project team

Abdul Wahab Qaisar · Hassaan Ahmad · Muhammad Huzaifa

Punjab University College of Information Technology (PUCIT)

[Architecture](docs/ARCHITECTURE.md) · [Product scope](docs/PROJECT_SPEC.md) · [Current status](docs/PROJECT_STATUS.md) · [Decisions](docs/DECISIONS.md) · [Operations](docs/OPERATIONS.md) · [Implementation plan](docs/IMPLEMENTATION_PLAN.md)
