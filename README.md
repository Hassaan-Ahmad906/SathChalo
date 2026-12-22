# SathChalo

University carpooling for students across Pakistan, built by the PUCIT project team. Android first, with student verification, separate driver/vehicle approval, shared rides, private chat, voice/video calls and campus staff workspaces.

[Download beta 0.1.0-beta.6](https://github.com/Hassaan-Ahmad906/SathChalo/releases/download/v0.1.0-beta.6/SathChalo-0.1.0-beta.6-arm64.apk) · [Beta notes](docs/APK_BETA6_HANDOFF.md) · [Figma](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv)

Beta.6 includes OTP password recovery, the current UI, reviewer support, national directory/campus signup and native Google fix. University email/password signup is enabled after owner-approved SMTP/template setup. The owner confirms live PC password recovery; fresh-account signup and phone OTP acceptance remain open. This is an academic beta; remaining physical-device, network, HD/performance and institutional acceptance is tracked in [status](docs/PROJECT_STATUS.md) and [acceptance](docs/ACCEPTANCE.md).

## How a student joins and gets verified

1. **Create an account:** Get started → select your university and campus → Continue with Google. A university email ending in `.edu.pk` is required. The email/password signup and inbox-code flow is also implemented; activation is approved, with fresh-account inbox confirmation still awaiting acceptance. See the [authentication audit and exact email templates](docs/AUTH_AUDIT.md). Existing users choose I have an account; provisioned accounts can also use their password.
2. **Enter Home:** Signing in opens the portal immediately. Home, Requests and Account remain available while an application is pending. Signing in never grants student, driver or staff approval.
3. **Apply under Requests:** Save a student profile with university, campus, legal name and student number. Complete private identity details, student/CNIC document photos, address evidence and review/consent. These are the five verification steps.
4. **Wait for university review:** Submission becomes pending. An assigned reviewer for that campus checks the evidence and current enrollment against authorized university records. The reviewer may approve, reject with a reason or request a new submission. The decision is recorded in the audit log. There is no automatic or AI approval.
5. **Use approved features:** Current student approval unlocks eligible ride discovery and passenger bookings. Rejected applications can be corrected and resubmitted. Expired, suspended or revoked approval restricts protected actions even if Home remains accessible.

Private CNIC/address evidence is available only through authorized review, never to other passengers or drivers. Document format checks do not establish authenticity or provide access to a government registry. Institutional participation and authorized enrollment records must be arranged by the operator; a university email alone is insufficient.

The reviewed [Pakistan directory](docs/UNIVERSITY_DIRECTORY.md) contains 286 HEC-listed universities and 487 campus/location records. 285 universities and 403 locations are selectable; restricted, historical, conditional and study-centre entries remain inactive. Selecting a campus pre-fills a new application and grants no approval or staff role. Existing profiles take precedence over local signup preferences.

## Driver and ride workflow

An approved student chooses Requests → Become a driver and submits licence and vehicle evidence. The campus reviewer separately checks licence validity/class and vehicle identity, capacity and evidence. Passenger approval does not imply driver approval.

A currently approved driver with an approved vehicle publishes a ride with public pickup points, time, available seats and the agreed PKR contribution. An eligible passenger requests a seat; the driver accepts or rejects it. Acceptance updates seats atomically. My trips holds the booking/trip status. Authorized booking participants can use private chat and foreground calls; access is rechecked when approval or booking status changes. After a completed shared trip, participants can rate or report their counterpart. Payments are not collected in the app.

## Who the staff are

There are **three staff role types**. Staff headcount is configurable: a campus may appoint multiple reviewers and coordinators. Student passengers and student drivers are users, not staff roles.

| Role | Responsibility | Boundary |
| --- | --- | --- |
| University reviewer (`university_admin`) | Reviews student and driver/vehicle applications, handles campus reports/appeals and publishes official reviewer support details. | Only assigned campuses; cannot approve their own application. Private review requires confirmed TOTP MFA. |
| Transport coordinator (`coordinator`) | Views campus transport counts and coarse demand summaries. | Aggregate information only; cannot inspect identity documents, approve applicants or assign staff. |
| System administrator (`system_admin`) | Manages campus reviewer/coordinator assignments and views staff/audit activity. | This role alone does not grant document review or applicant approval. A separate campus reviewer assignment is required for those actions. |

The university nominates trusted staff; an authorized platform operator establishes the initial system-administrator account through the documented administrative process. System administrators then use Staff workspace → Staff & activity to assign existing confirmed accounts a campus role, expiry and reason. A student cannot select or self-assign a staff role. A university head's job title does not automatically grant application access. Staff assignments can expire or be revoked, and privileged actions require server-verified MFA and scope. See [staff setup](docs/STAFF_SETUP.md) and [staff workflows](docs/STAFF_WORKFLOWS_SETUP.md).

## Verification support

An assigned university reviewer opens **Staff workspace → Reviewer contact**, enters official work contact details, explicitly enables publication and saves. This publishes only that reviewer's chosen office details to students whose saved profile belongs to the campus. Staff login emails and authenticator details are never taken from their account and displayed automatically.

Students open **Account → Account support** or **Verification support** from their application status. They see the campus reviewer's published office/name, work email, phone, location and hours where supplied. Email reviewer opens a mail app; Call reviewer opens the phone dialer. These actions do not create an in-app support ticket. The same reviewer supports student and driver verification. If no contact has been published, the app says so and does not invent a name or provide a dead contact button. Revoking/expiring the reviewer assignment or hiding its contact removes it from students' support results.

Beta.6 includes Forgot password? with an emailed numeric code and isolated recovery session. For an account created with Google, this sets a SathChalo password; the Google password is unchanged. Continue with Google remains available. Full copy/paste email subjects and HTML are in [authentication templates](docs/AUTH_EMAIL_TEMPLATES.md); exact manual dashboard checks and artifact details are in the [audit](docs/AUTH_AUDIT.md).

## Run and test

Use the locked dependencies and secure configuration instructions in [Windows setup](docs/SETUP.md). Keep `.env`, server secrets, real identity documents and APKs out of Git.

```powershell
npm.cmd ci
npm.cmd run web:review -- -ClearCache
```

Open **http://localhost:8083**. This is a local PC preview. Restart review mode after source changes; reloading forgets its in-memory sign-in session. Android uses secure native session storage. Light, Dark and device appearance are available, and the startup logo animation respects reduced motion.

For Android Studio, start an AVD or connect an authorized device, then run `npm.cmd run android:check` and `npm.cmd run android:windows`. See [Android installation/build guide](docs/ANDROID_PREVIEW.md) for standalone APK steps.

```powershell
npm.cmd run typecheck
npm.cmd run lint
npm.cmd run test:unit
npm.cmd run test:db
npm.cmd run test:ui
npm.cmd run test:auth
```

Run browser suites sequentially so they do not share or remove each other's output. Tests use synthetic identities and isolated browser profiles. Current outcomes and remaining checks belong in [test report](docs/TEST_REPORT.md), not an assumed release guarantee.

## Technology and project rules

React Native/TypeScript/Expo, Supabase Auth/PostgreSQL/private Storage/Realtime/Edge Functions, MapLibre/MapTiler, LiveKit and FCM. Ride ranking and contribution estimation use deterministic TypeScript; there is no paid AI service.

Use free plans without billing. The pilot is limited to 30 synthetic accounts, 50 rides and 100 bookings; calls have a five-minute cap and are not recorded. No payments, live tracking or profile-photo upload workflow is included. The shared logo and launcher assets come from the approved Figma file.

Develop on `develop`, with reviewed pull requests into `main`. Each completed task is reviewed, tested, documented, committed and pushed. Do not commit credentials or real student evidence.

[Architecture](docs/ARCHITECTURE.md) · [Product scope](docs/PROJECT_SPEC.md) · [Decisions](docs/DECISIONS.md) · [Operations](docs/OPERATIONS.md) · [Implementation plan](docs/IMPLEMENTATION_PLAN.md)
