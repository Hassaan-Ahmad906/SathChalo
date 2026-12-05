<!-- Text and tables transcribed from SathChalo V4.0 DOCX; original DOCX is included. -->

PROJECT SPECIFICATION  |  VERSION 4.0

Current approved amendments: [SCOPE_UPDATES.md](SCOPE_UPDATES.md). On 1 December 2026 the user clarified Pakistan-wide university targeting, mandatory dark/system appearance, centered caller identity and preserved Figma spacing, with roughly ten days remaining. These instructions override conflicting historical scope wording below; the original V4 transcription is retained.

# SathChalo

### University Carpooling & Ride-Sharing Application

Software Requirements Specification and System Design

Punjab University College of Information Technology (PUCIT)
BS Computer Science | Academic project

### Project team

| Roll number | Name |
| --- | --- |
| BCSF24M527 | Abdul Wahab Qaisar |
| BCSF24M534 | Hassaan Ahmad |
| BCSF24M552 | Muhammad Huzaifa |

### Document purpose

A development-ready specification for strict identity checks, secure real-time communication, AI-assisted matching and a 14-day Android MVP using no-cost service tiers, with a future paid upgrade path.

Status: Proposed design; no implementation or university approval is implied.

### Contents

1. Project overview and scope
2. Users, access control and strict verification
3. Student features and real-time communication
4. Ride lifecycle and safety
5. Administration and coordination
6. AI-assisted features
7. Architecture and integrations
8. Database design
9. Backend operations and business rules
10. User interface and navigation
11. Quality, privacy and security
12. Testing and acceptance
13. Fourteen-day development plan and future scope
14. Free-tier service plan and upgrade strategy
15. Zero-cost operating controls and launch checklist

## 1. Project overview and scope

### Problem statement

Students face high commuting expenses, overcrowding, unreliable transport schedules and inconvenient routes. Many students drive to university with unused seats while others travelling along similar routes struggle to find affordable transport. There is no organized mechanism in the proposal for connecting these students and managing shared journeys.

### Proposed solution

SathChalo is a strictly verified university carpooling platform. Drivers publish trips with routes, times, seats and contributions; passengers discover rides, request seats, chat and make in-app voice or video calls. The application coordinates existing commutes rather than operating a commercial taxi fleet.

### Objectives

- Reduce individual commuting costs through shared contributions.

- Connect students with compatible routes and schedules.

- Improve trust through mandatory identity, address, enrollment and driver-document verification, trip records and reporting.

- Reduce empty vehicle seats and encourage efficient travel.

- Use explainable matching and basic AI to improve ride discovery.

### Scope and assumptions

Initial release targets one university campus and Android devices, with home-to-campus and campus-to-home rides. Users may be passengers and, after approval, drivers. Staff roles are assigned by authorized administrators. Contributions are paid outside the app. The 14-day MVP retains essential verification, booking, communication and AI matching; enhancements are deferred. Real deployment requires university approval and confirmed policies. The academic pilot is capped at 30 test accounts; no paid subscriptions or billing-enabled services are required.

### Success criteria

A verified student can publish or find a ride, request a seat, communicate by chat or call, complete the journey and submit feedback. Unverified accounts cannot access ride functions; the system prevents overbooking and protects private information.

## 2. Users and access control

| Role | Responsibilities and access |
| --- | --- |
| Passenger | Search rides, request/cancel bookings, use ride-linked chat and calls, view trips, rate and report. |
| Driver | All student capabilities plus valid licence and approved vehicle, ride publication, request management and trip completion. |
| University Admin | Review CNIC, address, student card, licence and vehicle evidence; handle reports and suspend campus accounts. |
| Transport Coordinator | Monitor campus commute patterns, identify underserved areas, maintain pickup points and coordinate rides; no unrestricted access to documents. |
| System Administrator | Manage universities, staff permissions, system configuration, audit logs and operational health. |

### Permission principles

A user may hold multiple approved roles. Student access is scoped to their university by default. Staff must not approve their own driver verification. System administrators use separate privileged accounts. Sensitive records are available only for a defined operational need. All privileged changes are audited.

### Account states

DRAFT → PENDING_VERIFICATION → VERIFIED or REJECTED; VERIFIED may become SUSPENDED or DEACTIVATED. Rejected users may resubmit. Only verified, unsuspended students can use rides or communications. Driver approval is a separate gate; expired or revoked licences disable driving.

### Registration workflow

Sign in with Google (Supabase Auth) or a staff-provisioned password account → enter university email, CNIC and residential address → upload mandatory identity and student documents (plus licence for drivers) → submit for staff review → unlock eligible features after approval. An authenticated account is not proof of enrollment.

## 2.1 Mandatory student and driver verification

### Required account creation information

Full legal name, university email, student/roll number, campus, mobile number, 13-digit CNIC number and complete current residential address (house/flat, street, area, city and postal code where applicable). Staff verify university email and enrollment against authorized records; phone number is required, but paid SMS OTP is excluded from the MVP.

All students upload clear photographs of both sides of their CNIC and their valid university student card (both sides where applicable). Drivers additionally upload both sides of a valid driving licence, enter licence number, expiry and permitted vehicle class, and provide vehicle registration evidence. The licence is compulsory for driver registration, not passenger-only accounts.

Require current address declaration and supporting proof or university-authorized address confirmation; accept an appropriate alternative when a student lacks a bill in their own name. Do not display the residential address to other users. A map pin is optional and is not proof of residence.

### Strict verification procedure

1. Validate required fields and image quality, allowed file types and size; normalize the CNIC and detect duplicate identities using a server-side keyed digest. 2. A university reviewer compares names, photos, student number, document expiry and current enrollment against an authorized university record. 3. Check address evidence and driver licence/vehicle evidence for consistency. 4. Approve, reject with reason, or request resubmission; log the reviewer and decision.

Manual review is the MVP authority. Official CNIC or licence registry checks require authorized access and are not assumed; format checks or OCR do not establish authenticity. Students must not be auto-approved by an AI score. A driver application can remain pending while student passenger approval is granted.

### Enforcement and re-verification

Incomplete profiles remain restricted to onboarding and verification support. Enforce approval on the backend, not just UI. Recheck enrollment each academic term and licence expiry before publication; material document or address changes trigger review and suspend the affected permissions until resolved. Handle existing bookings safely and notify users on revocation.

## 3. Student features

| ID / module | Functional requirements |
| --- | --- |
| FR-01 Account | Google sign-in or staff-provisioned account, login, account recovery, mandatory CNIC/address/student-card submission and verification status. |
| FR-02 Driver profile | Submit valid driving licence and vehicle evidence at driver registration; edits require reapproval. |
| FR-03 Publish ride | Select start, campus/destination, planned route, date/time, pickup points, available seats and PKR contribution; preview and publish. |
| FR-04 Discover rides | Search by origin, destination, date, time window and seats; filter by price, distance and rating; display map/list. |
| FR-05 Booking | Request a seat with selected pickup point; driver accepts or rejects; passenger receives status; cancel under stated policy. |
| FR-06 My trips | View upcoming, pending, completed and cancelled rides and bookings; show trip details and participant status. |
| FR-07 Communication | Private ride-linked real-time chat and foreground voice/HD video calls; basic history, block/report and abuse controls. |
| FR-08 Notifications | Booking decisions/cancellations, new messages and call alerts; basic in-app and FCM push. Scheduled reminders are stretch. |
| FR-09 Feedback | Rate counterpart 1–5 after a completed shared trip; optional comment; report misconduct. |
| FR-10 Preferences | Stretch: save pickup areas, time window and notification preferences; opt out of personalization. |
| FR-11 Recurring rides | Future: weekly template creates dated ride instances; driver may cancel individual trips. |
| FR-12 Cost sharing | Show agreed per-seat contribution in PKR before requesting; store agreed amount; no automatic collection in MVP. |

14-day MVP: FR-01–09 and FR-12, including verified onboarding, one-to-one chat and foreground voice/video calling. FR-10 is a stretch goal; FR-11 is future scope. Basic staff views and AI-01/04 are required.

## 3.1 Real-time driver–passenger communication

### Instant messaging (FR-07A)

MVP: one-to-one, ride-linked text messages, timestamps, unread counts and push alerts. Add typing indicators, presence, delivery/read receipts and consent-based pickup sharing only if time permits. Never expose private residential addresses or documents.

Persist messages in PostgreSQL and deliver updates through private Supabase Realtime channels. Use client-generated IDs for deduplication and fetch missed messages on reconnection. Advanced offline message queues and ephemeral presence are stretch goals.

### Voice and HD video calling (FR-07B/C)

Use LiveKit React Native SDK (WebRTC) for foreground one-to-one voice/video calls. Target 720p at up to 30 fps where bandwidth permits, with adaptive quality and audio fallback. Required controls: accept/decline, mute, speaker, camera on/off and end call. Camera switching and advanced reconnection UI are stretch goals. Use the LiveKit Build plan; enforce two participants per room and a five-minute academic demo call limit.

Backend creates a call session for an eligible booking and issues short-lived, room-scoped LiveKit tokens. Notify recipient in-app and via FCM where configured; require acceptance before media starts. Log call states and timestamps. No recording. Native incoming-call UI, lock-screen answering and background wake-up are future enhancements; missed or expired calls must fail safely.

### Communication permissions and safety

Both users must be verified, unsuspended and linked by a pending or confirmed booking (including active trips); calls require recipient acceptance and neither user may have blocked the other. Cancelled/rejected bookings disable new calls/messages; completed trips retain read-only history and reporting. Rate-limit spam, revoke active sessions on suspension/block and keep telephone numbers private. Drivers should never interact with calls or chat while driving; disable initiation during active driving where feasible and show a safety warning.

## 4. Ride lifecycle and safety

### End-to-end workflow

Driver creates ride → system validates driver and route → ride appears in search → passenger requests seat → driver approves → seat reserved atomically → both receive confirmation → driver starts ride → driver completes trip → participants submit feedback.

### State transitions

| Entity | States and transitions |
| --- | --- |
| Ride | DRAFT → OPEN → IN_PROGRESS → COMPLETED. OPEN may become CANCELLED or EXPIRED. Full rides remain OPEN but cannot accept more bookings. |
| Booking | PENDING → CONFIRMED or REJECTED. PENDING or CONFIRMED may become CANCELLED; pending requests may EXPIRE. CONFIRMED → COMPLETED after trip completion, or NO_SHOW following documented resolution. |

### Cancellation and seat handling

Pending requests do not reserve seats. Acceptance locks the ride record, rechecks remaining capacity and confirms the booking in one database transaction. A pre-departure cancellation releases a confirmed seat once. Driver cancellation cancels all active bookings and notifies passengers. A material route, time or price change requires cancellation/rebooking or explicit passenger reconfirmation; do not silently change agreed terms.

### Safety features

- Verified profiles and approved vehicle details; use designated public pickup points where possible.

- Show only approximate pickup areas publicly; reveal agreed pickup details to confirmed participants.

- Report, block and moderation workflow with evidence access restricted to authorized staff.

- Optional trip start PIN and consent-based trip sharing with trusted contacts in a later iteration.

- Emergency screen can show campus security contact information and device emergency calling; the app does not guarantee emergency response.

## 5. Administration and coordination

| Module | Requirements |
| --- | --- |
| Student verification | Check CNIC, address evidence, card and enrollment; approve/reject with reason; track re-verification. |
| Driver verification | Check licence validity, class, expiry and vehicle evidence; approve, reject or revoke driver access. |
| Moderation | Review reports, record decisions, warn/suspend accounts and support an appeal process. |
| Campus dashboard | Basic counts of active/completed/cancelled rides and verification queue. Advanced utilization analytics later. |
| Transport coordination | Basic aggregate requests by coarse area and time; advanced shortages, pickup management and notices later. |
| System administration | Basic staff role assignment and audit view for one campus; advanced configuration and service monitoring later. |
| Audit records | Record actor, action, target, timestamp and reason for verification, moderation and privileged changes. |

### Staff interface

For the 14-day MVP, use role-specific screens inside the same app. University admin: verification queue and report resolution; coordinator: aggregate ride/request counts and popular areas; system admin: staff role assignments and basic audit view. Dedicated web dashboards and advanced analytics are future work.

### Analytics definitions

Seat utilization = confirmed/completed occupied seats divided by offered seats for completed rides; cancellation rate = cancelled rides divided by published rides in the selected period. Demand can use aggregated search/request counts. Suppress low-count geographic groups to reduce identification risk.

### Notifications policy

MVP notifications cover booking decisions/cancellations, messages and incoming calls while the app is active. Implement in-app updates and basic FCM push; scheduled reminders and rich native call notifications are stretch/future features. Use minimal push payloads, expiry and duplicate handling.

## 6. AI-assisted features

### AI-01: Intelligent ride recommendation (MVP)

Use a content-based ranking algorithm rather than training a large model. First filter by university, verified driver, open ride, available seats, destination compatibility and departure window. Calculate normalized scores from 0 to 1 for route compatibility R, time compatibility T, budget compatibility B and rating Q.

Match score = 100 × (0.45R + 0.30T + 0.15B + 0.10Q). R uses pickup proximity to the driver’s route or manually selected ordered waypoints; do not claim a road detour unless routing data is available. T decreases with departure-time difference; B compares contribution with the preferred maximum; Q uses a neutral default for new drivers. If budget is absent, redistribute its weight.

Example: R=0.9, T=0.8, B=1.0, Q=0.8 gives 87.5/100. Display “near your pickup point” and “departure matches your schedule” rather than presenting the score as a probability of safety. Implement in a Supabase Edge Function or database function. This is a heuristic recommender, not a trained ML model.

### AI-02: Personalized commute suggestions (stretch goal)

Use saved preferences and recent completed rides to recommend usual commute slots. Rank frequently used areas and departure windows; fall back to ordinary search for new users. Require opt-in for history-based personalization and permit clearing preferences.

### AI-03: Demand prediction (future scope)

Aggregate historical requests by campus, coarse pickup zone, weekday and hour. Start with a historical mean baseline. When enough observations exist, train a small regression model offline using Python; compare mean absolute error against the baseline on a chronological holdout. Publish predicted demand only in aggregate to transport coordinators. No model training is required for the MVP.

### AI-04: Suggested contribution (MVP; rule-based)

Estimate shared fuel cost using route distance, vehicle fuel efficiency and user-entered fuel price, divided among expected occupants including driver. Display assumptions, allow editing within policy and never automatically charge passengers. This is a calculator, not machine learning.

AI acceptance: eligible rides only; deterministic scoring; explanations visible; no sensitive demographic inference; fallback to normal search when scoring or map services fail.

## 7. Architecture and integrations

Mobile client (React Native + TypeScript / local Android build)
        ↕ Supabase Auth, APIs and private Realtime channels
Supabase Edge Functions / RPC ↔ PostgreSQL + private Storage
        → Firebase Cloud Messaging (push and call alerts)
Mobile client ↔ MapLibre + MapTiler Cloud (map tiles; optional routing)
Mobile clients ↔ LiveKit WebRTC media rooms (voice/video)
        ↑ short-lived room tokens issued by authorized backend

| Layer | Technology / purpose |
| --- | --- |
| Mobile | React Native + TypeScript; Expo development build compiled locally using Android Studio/Gradle; not Expo Go. |
| Backend | Supabase APIs, Edge Functions and database RPC for privileged or atomic workflows. |
| Database | PostgreSQL; relational records, constraints and transactions. PostGIS is an optional extension for proximity queries. |
| Authentication | Supabase Auth + Google OAuth; staff-provisioned fallback; no paid SMS/SMTP dependency. |
| Storage | Supabase private buckets for verification documents; authorized short-lived access. |
| Maps | MapLibre React Native + MapTiler Cloud Free; direct map requests, pin selection and optional directions; waypoint fallback. |
| Notifications | FCM on Firebase Spark; HTTP v1 dispatch from Supabase Edge Functions, no Firebase paid functions. |
| Design | Figma; wireframes, components, prototypes and usability testing. |
| Realtime messaging | Supabase Realtime Broadcast and Presence; PostgreSQL persists messages. |
| Voice / video | LiveKit Cloud Build + React Native SDK / WebRTC; private token-based one-to-one adaptive media. |

### Integration assumptions

Use managed free-tier Supabase, MapTiler and LiveKit Cloud. On Day 2 prove a local Android build, Google OAuth, map pins/coverage, FCM, room tokens and two-device media over Wi-Fi/mobile data. Test routing entitlement and Lahore coverage; if unavailable, use driver-selected waypoints and an entered estimated distance. No paid fallback. iOS and background calling are future work.

## 8. Database design

| Table | Key fields (proposed) |
| --- | --- |
| universities | id PK, name, email_domain, campus_location |
| profiles | id PK/FK auth.users, university_id FK, name, student_no, verification_status; no public CNIC/address |
| user_roles | user_id FK, role; composite PK |
| verification_requests | id PK, user_id FK, type, status, reviewer_id, reason, reviewed_at |
| vehicles | id PK, driver_id FK, plate, model, capacity, status |
| rides | id PK, driver_id FK, vehicle_id FK, university_id FK, origin, destination, route_geometry, departure_at, seats_total, seats_remaining, contribution, status |
| pickup_points | id PK, ride_id FK, label, coordinates, sequence |
| bookings | id PK, ride_id FK, passenger_id FK, pickup_id FK, agreed_contribution, status, created_at |
| messages | id PK, booking_id FK, sender_id FK, client_id, body, created_at, delivered_at, read_at |
| ratings | id PK, booking_id FK, reviewer_id FK, reviewee_id FK, score, comment |
| reports | id PK, reporter_id FK, reported_user_id FK, booking_id FK nullable, reason, status |
| notifications | id PK, user_id FK, type, payload, read_at |
| device_tokens | id PK, user_id FK, token, platform |
| preferences | user_id PK/FK, pickup_zone, time_window, budget, personalization_opt_in |
| audit_logs | id PK, actor_id FK, action, target_type, target_id, reason, created_at |
| private_identities | user_id PK/FK, encrypted_cnic, unique_cnic_digest, encrypted_address, phone, address_status |
| verification_documents | id PK, request_id FK, kind, private_path, expiry_at, review_status |
| driver_credentials | user_id PK/FK, encrypted_licence_no, licence_class, expiry_at, status |
| call_sessions | id PK, booking_id FK, caller_id FK, callee_id FK, room_id, type, status, started_at, ended_at |
| user_blocks | blocker_id FK, blocked_id FK, created_at; composite PK |

Relationships: University 1:N Profiles/Rides; Driver 1:N Vehicles/Rides; Ride 1:N Pickup Points/Bookings; Booking 1:N Messages/Calls and up to two Ratings; Verification Request 1:N Documents. Separate private identity and driver credentials. Use UUIDs, UTC and fixed-precision PKR. The schema is the target design; preferences is stretch scope.

## 9. Backend operations and business rules

| Operation | Behavior |
| --- | --- |
| submit_verification | Require complete mandatory fields and private document uploads; create pending request; no self-approval. |
| publish_ride | Check verified student, valid licence, approved vehicle, capacity, route, time and contribution. |
| search_rides | Return campus-scoped eligible rides; filter and rank using matching service. |
| request_booking | Validate passenger, pickup, ride eligibility and duplicate active request. |
| accept_booking | Lock ride row; validate driver ownership and pending status; decrement seats and confirm atomically. |
| reject/cancel_booking | Authorize actor and state; restore seat only if previously confirmed and eligible. |
| start/complete_ride | Driver-only valid transitions; finalize eligible bookings on completion. |
| cancel_ride | Atomically cancel active bookings; enqueue notifications. |
| send_message / submit_rating | Require eligible participants and no block; persist/deduplicate messages; rating only after completion. |
| review_report | Staff-only action scoped to campus; record reason and audit entry. |
| review_verification | Staff-only review, record evidence/decision, enforce separate driver eligibility and audit. |
| create_call / join_call | Check booking, verification, blocks and call state; issue limited room tokens; notify recipient. |
| end_call / block_user | End or revoke active media access; update call state; enforce communication restrictions. |

### Data integrity

Enforce 0 ≤ seats_remaining ≤ seats_total ≤ approved vehicle capacity through constraints and transactional validation. Use a partial unique index for one active booking per passenger/ride. Prevent self-booking; require pickup point to belong to ride. Rating must be 1–5 with one rating per reviewer per booking. Use idempotent request identifiers for retried critical operations; retain historical records and avoid destructive cascading deletes.

### Booking concurrency

If two passengers request the final seat, both may remain pending, but concurrent acceptance must allow only one successful confirmation. Return a clear “ride full” result to the other request. Notifications are sent after commit using a retryable outbox or equivalent queue.

## 10. User interface and navigation

| Screen group | Screens and interactions |
| --- | --- |
| Onboarding | Welcome, login, role choice, CNIC/address form, document capture, consent and pending/rejected status. |
| Student home | Search form, recommended rides, campus direction, date/time and saved commute. |
| Discovery | Map/list toggle, filters, ride card, ride details, driver/vehicle summary, request confirmation. |
| Driver tools | Vehicle setup, approval status, create ride wizard, route preview, manage requests, start/complete/cancel. |
| Trips | Upcoming/history, booking status, chat, incoming/outgoing voice/video call, cancellation and feedback. |
| Account | Profile, private verification, inbox/call history, block/report, preferences and logout. |
| Staff | Verification queue, report queue, campus dashboard, pickup points, authorized configuration. |

### Navigation structure

Student bottom navigation: Home | My Trips | Offer Ride | Inbox | Profile. Offer Ride guides unapproved drivers through verification. Staff see role-appropriate dashboard navigation.

### Design guidelines

Use consistent cards, clear primary actions and visible booking status. Provide loading, empty, error and offline states. Use readable contrast, sufficiently large touch targets, accessible labels and text alternatives for map-only information. Confirm destructive actions such as cancelling a ride. Use PKR and local date/time display while storing timestamps in UTC.

### Figma deliverables

Create a compact Figma component set and core flows on Days 1–2: onboarding, verification review, search/publication, booking, chat, foreground calls and feedback. Reuse screens and controls rather than designing a separate staff app.

## 11. Quality, privacy and security

| Requirement | Proposed acceptance target |
| --- | --- |
| Performance | Search within 3 s; chat p95 delivery ≤ 1 s and foreground call setup p95 ≤ 5 s on stable test network; HD conditional. |
| Reliability | No overbooking or duplicate active booking under concurrent acceptance tests; retry transient failures. |
| Authorization | Row Level Security for every exposed table; server-side role and ownership checks; campus isolation. |
| Authentication | Secure sessions, Google OAuth or staff-provisioned account, university email/enrollment review, mandatory document approval and staff TOTP MFA. |
| Privacy | Private CNIC/address/licence images; least privilege, masked identifiers, opt-in personalization and location. |
| Security | HTTPS, encryption at rest, private channels/rooms, token expiry, rate limits and audited access. |
| Accessibility | Readable text, labeled controls, accessible status messages and non-map discovery alternative. |
| Maintainability | Typed interfaces, modular features, versioned migrations, code review and documented setup. |
| Recovery | Manual export and restore test with synthetic data; automatic managed backups are not included in Supabase Free. |

### Data handling

Store CNIC, address and licence data separately from public profiles; encrypt sensitive fields and use a keyed CNIC digest for duplicate detection. Private Storage only; short-lived reviewer access, no public URLs, no identity data in logs, notifications, chat or AI. Restrict reviewer downloads, audit access and delete raw documents after 30 days from final review unless an approved appeal/retention need applies. Keep only necessary verification metadata; define retention for messages and call metadata, deletion and backup expiry with university policy. No call recording or continuous location in MVP. Never expose service keys in the app.

### Operational boundaries

University approval, authorized identity/address checks, consent, retention, third-party media processing, liability, emergency procedures and cost-sharing rules require stakeholder review before real deployment. Use synthetic documents for demonstrations. HD and low latency are targets, not guarantees on every network.

## 12. Testing and acceptance

| Test | Expected result |
| --- | --- |
| T01 Unverified user attempts booking | Denied; verification guidance shown. |
| T02 Approved driver creates ride | Valid ride appears in eligible search. |
| T03 Invalid seat count or past departure | Validation rejects publication. |
| T04 Two acceptances for one seat | Only one confirmed; capacity stays nonnegative. |
| T05 Duplicate booking request | Single active request remains. |
| T06 Passenger cancels confirmed booking | Seat restored once; notification recorded. |
| T07 Driver cancels ride | Active bookings cancelled; participants notified. |
| T08 Unauthorized chat or document access | Denied by backend policies. |
| T09 Rating before completion | Rejected; post-completion rating permitted once. |
| T10 Recommendation ordering | Higher eligible score ranks first; ineligible rides excluded. |
| T11 Maps or push failure | Clear fallback; no booking data lost. |
| T12 Cross-campus staff access | Denied outside authorized campus. |
| T13 End-to-end journey | Registration through completed ride and feedback succeeds. |
| T14 Privacy and accessibility | No public exact pickup address; key actions usable without map. |

### Testing approach

Unit-test scoring, validation and state transitions; integration-test database RPCs, RLS and notification dispatch; perform end-to-end testing on two student devices and one staff account. Use seeded synthetic records, not real student documents. Record test results and unresolved defects before demonstration.

### Acceptance gate

Core ride lifecycle, strict verification, secure real-time communication, recommendation explanations and fallback behavior must pass. No critical authorization, privacy or capacity defects may remain.

## 12.1 Additional verification and communication tests

### Identity and access acceptance

T15 Missing CNIC, address or student card → submission blocked. T16 Duplicate CNIC or inconsistent document → flagged for review; no automatic approval. T17 Passenger without licence → can be verified as passenger only; driver without valid licence → cannot publish.

T18 Expired licence, suspended student or changed address pending review → affected functions denied on backend. T19 Unauthorized user attempts to view CNIC images/address or staff from another campus → access denied; audit recorded. T20 Reviewer rejects with reason → student receives status and can resubmit.

### Real-time communication acceptance

T21 Two authorized devices exchange messages and unread counts update without refresh; test receipts if implemented. T22 Disconnect/reconnect → missed messages synchronize without duplicates. T23 Nonparticipant or blocked user attempts to join channel/room → denied; no media or messages disclosed.

T24 Foreground voice/video calls → recipient accepts or declines, timeout handles missed calls, controls work and tokens expire. T25 Good network → target 720p; measure setup time; throttle bandwidth → quality reduces or audio fallback, no crash. T26 Denied camera/mic, background app or delayed push → clear fallback/safe timeout. T27 Block/suspension during call → session revoked; no new messages/calls.

### Measurement and demonstration

Use two physical phones, Wi-Fi and mobile data, simulated poor connectivity and synthetic verification documents. Measure end-to-end chat delivery and accepted-to-connected call setup over repeated trials; report p95, negotiated resolution, packet loss and failures. Proposed targets are not measured results.

## 13. Fourteen-day development plan and future scope

| Phase | Deliverables |
| --- | --- |
| Days 1–2 | Freeze scope, schema and Figma flows; create free Supabase, MapTiler, FCM and LiveKit projects; prove local Android build, login, maps and calling on two phones. |
| Days 3–4 | Implement sign-in, CNIC/address/card/licence and vehicle uploads, private storage, staff approval and RLS. |
| Days 5–6 | Build ride publication, map/list discovery, seat request and transactional accept/reject/cancel. |
| Days 7–8 | Integrate trip lifecycle, private chat, foreground voice/video calls, in-app alerts and basic FCM. |
| Days 9–10 | Complete matching, contribution estimate, ratings/reporting, basic staff views; freeze new features. |
| Days 11–14 | Integrate and test security, concurrent booking and two-device communication; fix defects, build APK, seed demo and rehearse. |

### Suggested responsibility split

| Member | Primary ownership |
| --- | --- |
| Abdul Wahab Qaisar | Mobile UI, reusable Figma components, onboarding/document capture, ride screens, chat/call UI and staff screens. |
| Hassaan Ahmad | Supabase schema/auth, private storage and verification/RLS, booking RPCs, authorized room tokens and security tests. |
| Muhammad Huzaifa | Maps, ride ranking and cost estimate, Realtime messaging, LiveKit and FCM integration; simple coordinator counts. |

Three members work in parallel; review and merge daily. Day 2 is the native-call feasibility gate; Day 10 is feature freeze. Days 11–14 are reserved for integration, security tests, fixes and demo. If behind, drop stretch features before compromising verification, authorization or booking integrity. This is an ambitious target, not a delivery guarantee.

### Future enhancements

Stretch/future: preferences/history personalization, typing/presence/read receipts, recurring trips, demand prediction, rich background calling, iOS, live tracking, trip PIN, multi-campus rollout, staff web dashboard and digital payments. Do not add these before the mandatory MVP passes tests.

### Conclusion

SathChalo combines verified carpooling, secure booking, foreground voice/video, fast chat and explainable recommendations. The 14-day Android academic MVP uses managed no-cost tiers and simplified staff views. Real deployment requires testing, privacy approval and a capacity/cost review.

### Source and design decisions

Sources: SathChalo(Proposal).docx and v3.0 specification. Version 4.0 retains the 14-day MVP and strict verification, substitutes MapLibre/MapTiler for Google Maps, uses Google OAuth and staff-assisted recovery, and adds no-cost operating controls. Pricing references follow in Sections 14–15.

## 14. Free-tier service plan and upgrade strategy

Pricing checked against official documentation on 30 November 2026. All core services have a no-cost option suitable for a small academic demo. Limits are provider allowances, not service guarantees. Keep every account on its free plan; never enable pay-as-you-go or attach a billing account for the term project.

| Service / free selection | Published allowance or constraint | Future upgrade |
| --- | --- | --- |
| Supabase Free: database, Auth, Storage, Realtime, Edge Functions | 500 MB database; 1 GB file storage; 5 GB uncached egress; 50,000 monthly active users; 200 peak Realtime connections; 2 million messages and 500,000 function calls/month. [1] | Supabase Pro / Team; same schema and SDK. |
| LiveKit Cloud Build: WebRTC | 5,000 participant-minutes and 50 GB downstream/month; 100 concurrent connections; free cap stops further usage. [2] | LiveKit Ship / Scale or self-hosted server. |
| MapLibre RN + MapTiler Cloud Free | Open-source renderer; 100,000 API requests/month for third-party SDK usage; free non-commercial plan stops service when quota reached. [3] | MapTiler Flex or another compatible tile provider. |
| FCM / Firebase Spark | Cloud Messaging has no service charge. Do not enable Blaze, Cloud Functions or paid SMS. [4] | FCM remains free; scale backend dispatch separately. |
| Google OAuth + Supabase Auth | Basic identity scopes only; no paid OTP or SMTP required for OAuth. Staff account recovery fallback. [5] | University SSO or authorized SMTP when available. |
| Local AI, React Native, TypeScript, Android Studio, GitHub Free, Figma Starter | No paid inference or hosting; local Android APK build and private Git repository. Figma: use one shared design file. [6] | Paid design seats, CI/build services or ML hosting only if needed. |

### Maps and routes without billing

MapTiler map rendering uses direct HTTPS requests with attribution and key restrictions; do not proxy its API without permission. Pin public pickup points manually. Test optional MapTiler directions access and coverage on Day 2; routing is metered at eight request units per route where available. If unavailable, use driver-entered waypoints and estimated distance; label it as an estimate. Do not rely on public OSM tile servers for production. [3]

## 15. Zero-cost operating controls and launch checklist

### Pilot budget and quota guardrails

Target 30 test accounts, 50 rides and 100 bookings over 14 days. For storage, cap uploads at 500 KB each after readable client-side compression; assume eight images per account (approximately 120 MB for 30 accounts). Reject blurry scans. Reserve headroom for resubmission and track egress. Use synthetic documents and manually export only synthetic test data. Set project alerts at 50% and 80% of quota; pause discretionary features at 80%.

LiveKit usage example: 60 two-person calls × 5 minutes × 2 participants = 600 participant-minutes. Monitor actual downstream transfer; bandwidth may be the limiting resource before minutes. Limit each call to five minutes, no recordings or telephony, and use adaptive 720p video with audio fallback. When quotas are exhausted, disable new calls and retain chat if available. Never auto-upgrade.

### Authentication and delivery details

Google sign-in establishes an authenticated identity, not student status. Record and separately verify the university email using authorized staff records and university-controlled confirmation. If Google login is unavailable, staff may provision accounts after identity checks using Supabase Admin API on the server; use unique temporary passwords, require change, and staff-mediated recovery. Default Supabase SMTP only sends to team members; use existing approved university SMTP if available, otherwise do not offer email reset. [5]

### Day 1–2 launch checklist

Create free projects; confirm regional availability, account eligibility and quota dashboards. Use separate Firebase Spark project, restrict OAuth redirect URLs and mapping key, and store FCM service-account and LiveKit secrets only on the backend. Test app on two Android devices using local development builds. Install final signed APK directly for assessment; app-store registration, paid domains and public production hosting are excluded.

### Official references (accessed 30 November 2026)

[1] Supabase pricing: https://supabase.com/pricing

[2] LiveKit quotas: https://docs.livekit.io/deploy/admin/quotas-and-limits/ ; plans: https://livekit.com/pricing

[3] MapTiler pricing: https://www.maptiler.com/cloud/pricing/ ; routing: https://docs.maptiler.com/cloud/api/routing/ ; MapLibre: https://maplibre.org/maplibre-react-native/

[4] Firebase: https://firebase.google.com/pricing

[5] Auth: https://supabase.com/docs/guides/auth/social-sign-in/auth-google ; SMTP: https://supabase.com/docs/guides/auth/auth-smtp

[6] Local builds: https://docs.expo.dev/guides/using-livekit/ ; GitHub: https://docs.github.com/en/get-started/learning-about-github/githubs-plans
