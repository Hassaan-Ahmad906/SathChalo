# Technical decisions

## 28 December - private orientation and opt-in assistance

Warm SDK code without hidden tile requests. Local current-position preview requires foreground permission and clears on background/expiry; it never becomes a pickup or sharing consent. Preserve the public map picker only during its owned pending OS permission request. Use existing authorized trip history only after explicit analysis, with bounded session-only repeat detection. Separate private call/activity channels from OFF-by-default local weekly tips; no paid model, campaign sender, auto media join or background tracking. Add only officially reviewed campus metadata, retaining inactive-site restrictions.

## 27 December - deterministic commute assistance

Extend existing AI-01/AI-04 with truthful result summaries and local sorting of
only the backend-authorized set. Best matches preserves backend order; no new
eligibility inference, safety prediction, profiling, LLM or paid provider. Reuse
current road-route cache for an editable fuel-distance suggestion only when all
meeting points have public pins. Bind account, complete path, driver mode and
15-minute freshness; never overwrite an entered distance or silently fetch a new
route. Fuel price remains driver supplied and contribution approval stays manual.


## 27 December - quiet foreground activity alerts

Use the existing minimal authorized notification DTO and shared private refresh
channel, never raw push text. Start/resume silently, deduplicate per exact revision,
bound the visible queue and refetch on hints with a two-second coalescing floor.
Poll only in foreground and stop denied sessions until navigation/resume. Hide
alerts during private forms/reviews, the current conversation and the call modal.
Opening an alert acknowledges its exact revision and independently reauthorizes
the destination; access denial clears it. No message body/name/GPS in the banner,
no native notification permission request, media auto-join or new service.


## 26 December - explicit campus fallback and role controls

The owner authorizes expanded coordinator/admin portals and reviewer fallback.
Keep explicit campus assignments, server-derived actor and signed TOTP AAL2.
Availability means eligible active assignments, not connection presence. Reviewer
first, then assigned campus coordinator, then global administrator; exclude the
applicant from the availability decision. Serialize assignment/absence decisions
and preserve all evidence, manual checks and self-review denial. Do not mint a
reviewer assignment or auto-approve a student as a fallback shortcut.

Coordinators may manage reviewers in their campuses, not peer/higher roles or
other campuses. Global administrators manage campus reviewer/coordinator roles;
system-role bootstrap remains trusted owner provisioning. New member controls
are audited restrictions/revocations, not hard deletes. Restoration cannot renew
expired approval or overrule another administrator's restriction/newer moderation
suspension. Driver reapplication permission does not grant driver approval.

Operational profiles expose real bounded trip/rating summaries and omit identity
evidence/contact credentials/rater IDs. Private application evidence remains
case-bound even for system admins. Self profiles are auth.uid-bound and read-only.
Published work contacts and a direct Requests action help nontechnical students.
Separate coverage, member, team, moderation, analytics and support tasks reuse the
approved mobile theme; protected views clear inline and resume the selected task.
No new dependency, native permission, paid service or provider setting.

## 26 December - one route for a started trip

Owner requests fastest by default, pale alternatives, driver-only control and
synchronized live maps. Keep the published public itinerary and compute one
canonical ORS fastest/shortest pair for the active trip. A 45-second database
lease deduplicates initialization; the fixed-host server adapter reuses existing
free-provider quotas. MapTiler personal responses are not cached or shared.
Store the route in private RLS tables, accessible only through scope-checked
interfaces. Current driver selects a stored option with revision compare-and-set;
passengers read the same revision. Lock rechecks prevent completion/revocation
races. Purge on expiry/completion/revocation. Public meeting points, fares and
capacity do not change when selecting an alternative.

Do not send live GPS to the shared directions provider or retain a movement
trail. Existing consented foreground leases supply the current driver point for
approximate remaining distance/time and completed-road styling on both clients.
No traffic ETA, background navigation or automatic off-route provider requests.
Legacy rides without public route pins retain a landmark/location fallback.
Preserve ORS/OSM licence attribution. No new dependency, permission or cost.

## DEC-054: integrated places and bounded road comparison

26 December2026: owner requested synchronized search/map selection and full
shortest-road previews. Use one paired name/coordinate field, forward suggestions
and reverse naming that preserves the exact pin; invalidate coordinates when
search text changes. Abort stale/background work. Compare fastest and shortest
automatically after public endpoints are selected; personal15-minute cache avoids
requests for option/wizard switches. Draw actual road geometry and its alternative.

Android retains direct MapTiler and its existing restricted public key. PC uses
server-only openrouteservice/HeiGIT, owner-confirmed Standard free/no billing.
Live checks caught retired ORS endpoints; the corrected fixed host is
api.heigit.org, with pelias/v1 and openrouteservice/v2 paths. Online session and
current approval precede serialized provider budgets. No shared lookup/route
cache or stored queries/GPS history. Free ceilings fail closed; no paid fallback.
Discovery intersects at most50 authorized pilot results with public endpoint/
pickup proximity; retain all server hard filters/campus checks and label the
proximity radius as straight-line. Road distances/ETAs remain provider estimates
without live traffic; private GPS routing is an explicit snapshot action.

## DEC-053: free maps and private foreground trip positions

25 December2026: explicit owner approval extends the old no-live-GPS MVP.
Keep MapLibre, add no-key OpenFreeMap light/dark Android/web maps, retain direct
MapTiler Free shortest/fastest directions with temporary personal cache and
bounded reservations. Public route plans never contain GPS. Private latest-point
leases use per-read/write authorization, session-bound stop, expiry/minute purge,
empty private hints and a pilot cap. No background tracking, provider proxy,
paid upgrade or relaxed key restrictions. Full behavior/evidence: LIVE_MAPS.md.

## DEC-052: explicitly published campus reviewer contacts

15 December 2026: verification support must connect to the related university
reviewer rather than repeat application navigation. A current campus reviewer
may publish their own official work contact after online/signed TOTP checks.
Keep contact records private and expose only published work fields through a
student RPC deriving the campus from the caller's saved profile. Never expose
Auth emails, staff IDs or authenticator data as support details. Expiry,
revocation, inactive campus or unpublishing removes contacts from new reads.
Save operations are naturally idempotent, audited without contact payload,
and reconciled by reload after transport uncertainty. No new paid messaging
service, support-ticket system or seeded real contact is introduced.

Recorded 30 November 2026 (Asia/Karachi). Decisions apply to the approved V4.0 scope; untested integrations are labelled accordingly.

## DEC-001: approved design is the implementation baseline

The user said `sure design is approved startdvelopemnt`. This unambiguously releases the Phase 1 gate. Implement Figma V1.0 in file `M3vqmrr49Pg6OROno9DWFv`. Material UI, cost, scope and security changes still require user approval. The Figma frame index is in [UI_BASELINE.md](UI_BASELINE.md); the current approval is in [PROJECT_STATUS.md](PROJECT_STATUS.md).

## DEC-002: one Android app with role-specific navigation

Use React Native, TypeScript and Expo Router. Authenticated state, verified student access, approved driver capability and assigned staff roles are separate checks. Server authorization remains authoritative. Staff screens stay in the same app; system administrators use separate privileged accounts.

## DEC-003: local native development builds

MapLibre and LiveKit require native modules. Use Expo development builds compiled locally with Android Studio/Gradle; Expo Go is not a valid acceptance environment. Keep native configuration in app configuration/plugins and generate native projects through Expo where possible. If a native change cannot be expressed reproducibly, record the reason before changing the generated-project policy. No paid build service or store publication is required.

## DEC-004: SDK selection is provisional until an installed build passes

The official [Expo compatibility table](https://docs.expo.dev/versions/latest/) currently lists SDK 58 with React Native 0.88, React 19.3.0, minimum Node 22.13.x and Android compile SDK 37. Node 24.11.1 is present. Start package selection from this stable SDK family, then inspect exact package peer requirements and lock compatible patch versions at APP-01. Do not select beta/canary packages to bypass incompatibility.

[MapLibre's setup guide](https://maplibre.org/maplibre-react-native/docs/setup/getting-started/) requires React Native at least 0.80 and the new architecture for v11. [LiveKit's Expo guide](https://docs.livekit.io/transport/sdk-platforms/expo/) describes native packages/config plugins and local development builds. This evidence establishes the intended setup path; compatibility of the complete package set is not yet proven.

Use a project-compatible JDK 17 for the feasibility build, following [React Native's environment guide](https://reactnative.dev/docs/set-up-your-environment) and the generated Gradle toolchain. Java 26 being installed is not proof of compatibility. Reconcile any SDK guide differences against the chosen version's generated project and official compatibility table.

## DEC-005: repository agreement precedes publishing

The user authorized a new repository. Created private Hassaan-Ahmad906/SathChalo using the existing Windows GitHub sign-in after confirming the name was unused. Use develop with PRs into main. Seed both branches with the same first baseline commit because the repository is empty; there is no existing branch history or protection to bypass. Preserve and inspect remote history before later work. The original handoff remains locally archived and ignored; version the Markdown specification and approved design index under docs.

## DEC-006: images remain separated by purpose

Verification documents, licence evidence and vehicle registration/photo evidence belong in private Supabase Storage with database metadata and constrained access. Never reuse verification images as public avatars. Approved user avatars are initials; user-uploaded profile photos have not been added. Store no real identity images in the academic demo or repository.

## DEC-007: secrets and authority remain server-side

Only public restricted client identifiers may use EXPO_PUBLIC_* variables. LiveKit signing, service-role/database credentials, OAuth client secrets, FCM service-account credentials and identity encryption/HMAC keys stay in backend configuration. CNIC duplicate detection is keyed server-side; mobile bundles cannot contain the key. No RLS bypass to make a demo work.

## DEC-008: simple providers and deterministic logic

Keep auth, maps, messaging, media and notifications behind small feature-focused adapters, allowing future service replacement without a second backend. Ranking and contribution calculation are deterministic TypeScript, not paid inference. Use public waypoint estimates with honest labels when routing is unavailable. Do not introduce a general plugin framework or speculative services.

## DEC-009: no additional spending

Use the documented free pilot plans and verify live terms, account eligibility and quota behavior before provisioning each integration. No billing account, auto-renewing trial, auto-upgrade, paid API or public production deployment is authorized. Current service allowances have not been revalidated in this baseline task because no service has been provisioned.

## DEC-010: installed version family and PC verification

Live official npm metadata confirmed Expo 58.1.0, the official template's React Native 0.88.1/React 19.3.0 and TypeScript 6.0.3. The project's Node 24.11.1 satisfies Expo's declared engine range. Save exact direct dependency versions and retain package-lock.json; use Expo's compatibility selection for native modules.

The user will test on this PC. Include a local-only browser preview for entry UI checks and set up an Android emulator for native functionality. Browser testing does not expand the release scope into a production web app and does not replace required physical-phone media measurements. The development Android identifier is pk.edu.sathchalo.app; record any requested change before OAuth/FCM configuration binds to it.

## DEC-011: scoped fingerprint dependency remediation

The first npm audit reported three moderate entries from one underlying [minimatch advisory](https://github.com/advisories/GHSA-g3hv-75wg-m249): Expo 58.1.0 → @expo/fingerprint 0.22.0 → minimatch 10.2.6. npm's suggested forced downgrade to Expo 52 would contradict the selected native stack, so it was not applied.

Override minimatch only underneath @expo/fingerprint to the already available patched version 11.0.9. Other consumers keep their compatible dependency branches. After installation npm reported zero vulnerabilities, the actual Expo Android fingerprint API successfully generated a fingerprint with 31 sources, and Expo Doctor passed 20/20 checks. Reassess this override when upstream updates its declared dependency; do not silently remove it.

Expo's current React lint plugin declares ESLint support through version 9. ESLint 9.39.5 is pinned for that compatibility despite its upstream deprecation notice; do not bypass peer validation to force ESLint 10. This is a documented development-tool maintenance limitation, not a reason to downgrade the application SDK.

## DEC-012: compact screens and purposeful scrolling

Historical rule: its visible-scrollbar guidance is superseded by DEC-016 below.

On 1 December 2026 the user requested compact layouts without ambiguous scrolling. Keep actions visible, reduce decorative space on short screens and use focused steps for long forms. Enable a visible scroll indicator only for actual overflow; retain scrolling when required for lists, errors, keyboard access or larger text. Maintain readable type and at least 48 px touch targets. The approved 393 × 852 visual baseline remains; responsive composition may adapt to the available space. Record this rule in the Figma review guide and validate each implemented screen at short/narrow sizes. Browser viewport tests do not replace Android keyboard/text-scale testing.

## DEC-013: native configuration before account data

The generated Android template enabled automatic application backup and requested legacy external-storage access. Set android.allowBackup=false and block READ_EXTERNAL_STORAGE/WRITE_EXTERNAL_STORAGE through app.json, preserving reproducible native generation. Document uploads must use scoped picker/camera access when implemented; do not restore broad storage access as a shortcut. This configuration is preparation, not proof of secure session storage or device privacy behavior.

Install the compatible expo-system-ui 58.0.7 selected by Expo's bundled module catalog to apply the approved light appearance. Pin the exact dependency and lockfile. Generated Android files remain ignored; no manual native patch is required. Native generation confirms the intended manifest and resources, while actual build/device acceptance remains outstanding.

## DEC-014: user-approved scope and appearance revision

Follow SCOPE_UPDATES.md. Pakistan-wide university targeting replaces the single-institution product assumption; retain data-driven university/campus scopes and server verification. Dark/system appearance is now mandatory. Light Figma spacing remains the code reference. UI-03 restores it instead of squeezing small screens. app.json uses automatic system appearance, with explicit application theme choices and readable on-brand text. Voice caller identity is centered; initials remain the fallback when no suitable profile image is available. The labelled development call review grants no session, permissions or media access.

## DEC-015: provisioned authentication foundation

Use exact Supabase JS 2.120.0 with a current publishable key. Reject private keys in the build configuration as well as the runtime client. Native tokens use SecureStore; browser preview tokens remain in memory and disappear on reload. Validate restored accounts with getUser; retain only account id/email in the UI context. Never derive verified student, driver or staff authority from editable user metadata. The client has no account-provisioning/admin API or direct verification bypass.

Change password through the authenticated user's updateUser operation, supplying current_password; use a 12–128-character new-password policy and confirmation, and reject unchanged passwords. The matching minimum and current-password rule must also be enabled in provider settings; this client validation alone does not enforce server policy. No paid leaked-password feature, SMS or SMTP dependency was introduced. Google remains unavailable until its provider/redirect integration is configured and tested. Staff provisioning/recovery and verified university/driver access remain separate server workflows.

## DEC-016: restrained controls and progressive disclosure

The latest user review requests hidden scrollbars, fewer repeated instructions and centered icons. Hide only indicators, preserving necessary scrolling and persistent primary actions. Use shared 48 px icon controls with accessible names, 56 px inputs/actions, consistent stroke icons and soft surface elevation. Keep field labels, navigation captions and critical verification/error information. Show password-change controls only to an authenticated account; server authorization remains unchanged. Use exact Lucide React Native 1.85.0 (ISC) with compatible existing SVG support. Export the original padded SC typography mark from Figma for browser/app branding; keep imagery proportional, upright and uncropped. This supersedes the older compact/visible-indicator guidance without changing the approved product scope.

## DEC-017: project-local Windows Android toolchain

Use a checksum-verified, ignored Microsoft JDK 17 for React Native's jvmToolchain(17). Studio's JBR 25 can run Gradle 9.4.1 but does not satisfy that compiler requirement. Keep global Java/PATH unchanged. The Windows runner selects local tool paths, supplies Studio's local Java configuration and aligns generated daemon criteria to installed Java 17; criteria override JAVA_HOME. Keep generated Android files, SDK/JDK downloads and binaries out of Git. Use native Metro port 8084 separately from browser 8083. Serialize IDE sync and terminal builds to avoid build-logic locks; on this 16 GB PC pause idle project services when needed for emulator memory. This is local Android setup, with no cloud build subscription or paid service.

## DEC-018 University profile access

Treat university and campus as a linked data pair. Owners can edit only draft or rejected profiles. Authenticated clients can write profile fields but have no write grants for approval, staff assignments or audit records. The verified roll-number index applies at approval within a campus. Drafts can share an unverified number so one account cannot reserve a number or discover an existing applicant through a uniqueness error. Staff review, document handling and server-side CNIC deduplication remain separate work.

Run policy tests against a fresh in-memory PostgreSQL instance with [PGlite](https://pglite.dev/docs/about), pinned as a development dependency. The fixture recreates the API roles and trusted auth claims for SQL tests. Validate JWT and API behavior against Supabase separately before pilot use.

## DEC-019 Private student verification data

Expose only owner-scoped verification request status to the client. The server accepts and validates uploaded bytes, encrypts the identity payload and computes the keyed CNIC digest before calling the restricted submission function. The function takes only ciphertext, digest and a version number, checks that the mandatory evidence metadata exists, and commits status, evidence references and audit in one database transaction. The private bucket limits each file to 500,000 bytes and JPEG or PNG. [Supabase Storage access control](https://supabase.com/docs/guides/storage/security/access-control)

The document bucket and its metadata deny direct mobile access. Staff evidence viewing will require a separately authorized and audited service. Duplicate digest errors must be mapped to a generic submission error at the server boundary. The server must validate actual file bytes, enforce both student-card sides when required, restrict review to scoped MFA-authenticated staff and implement the approved retention policy. This migration does not collect identities or issue upload URLs on its own.

## DEC-020 Private identity cryptography

Normalize identifiers and require consent before sealing the payload. Use Web Crypto AES-256-GCM with a random 12-byte nonce and bind the authenticated UUID and encryption key version as additional data. Store the nonce, ciphertext and authentication tag together. Store the consent version and server timestamp inside the encrypted payload. A separate 32-byte key signs the normalized CNIC with a domain-separated HMAC-SHA-256 for server-only duplicate checking. Store keys in the server secret manager. Before rotating the HMAC key, plan to recompute the existing digests so duplicate detection stays consistent.

## DEC-021 Verification upload lifecycle

Admit one upload per account through a private database record before decoding or storing files. Generate its UUID on the server; clients cannot choose another applicant's object prefix. Retain failed attempts for the five/hour budget and enforce a one-minute cooldown. Lock the profile before the attempt in every lifecycle function. Abort must confirm cleanup is safe before deleting any objects; if its response is unavailable, retain files for reconciliation rather than risk deleting submitted evidence. A scheduled orphan/retention worker remains required before pilot release.

## DEC-022 Edge upload validation

Validate every bearer token through the auth server, without trusting client account IDs or decoded JWT claims. Bound the complete body to 2.6 MB and each file to 500,000 bytes. Decode JPEG with the pinned BSD-licensed jpeg-js 0.4.4 using explicit memory/resolution limits and re-encode without source metadata. For the mobile PNG subset, check chunk CRCs, dimensions, colour/depth, bounded streamed inflation and scanline filter bytes; reject animation/interlace/palette variants and remove ancillary metadata. No image format check proves document authenticity or readability; scoped staff review remains mandatory. Limit images to two megapixels and process serially under the [Edge resource limits](https://supabase.com/docs/guides/functions/limits); hosted performance remains an acceptance check.

Keep each function's exact npm imports in its own deno.json with an integrity lock, following [Supabase dependency guidance](https://supabase.com/docs/guides/functions/dependencies). Deno checks/lints server modules separately from the mobile TypeScript/ESLint project. jpeg-js is only a development dependency in the mobile repository for contract tests, and is imported by the deployed server through its Deno configuration.

## DEC-023 Basic student profile drafts

Reuse the existing public-key Supabase client and its protected session storage. Remount the profile form when the authenticated account changes; discard stale directory responses. University selection clears the campus, and both the client action and server RLS enforce a matching active pair. Searchable selection uses shared typography, theme and 48px controls. A directory response reaching its 500-row cap fails explicitly rather than silently presenting a truncated list; server-side search/pagination can replace that limit when the catalog grows.

Whitelist only full name, student number and university/campus in writes. Insert a new owner row or update an editable row explicitly; avoid upsert because it attempts to update the protected id column. Auth metadata never grants verification. Keep email bound to the current provisioned account; personal Google accounts will need an explicit university-email collection/review flow at the OAuth milestone. Private mobile/identity data belongs in encrypted verification, not the basic profile table. Until later steps are connected, label the action Save profile and report the remaining verification requirement.

## DEC-024 Verification declarations and hosted checks

Require explicit current-address and detail-accuracy declarations at the server boundary, in addition to consent, and seal them into the private identity payload. A 401 on POST alone cannot prove an Edge function exists: verify its exact GET method response and CORS behavior too. Use local CLI authentication for development deployments. A metadata check does not justify revealing API keys; use the normal application sign-in flow for authenticated integration tests.

## DEC-025 Private onboarding and photo handling

Keep unsent identity/address data in component memory. Revoke browser blob URLs and delete only validated app-cache files when replacing/removing photos or discarding/submitting/leaving the form; preserve gallery originals. Native cleanup failures remain private cache files for OS expiry and need device/crash validation before pilot use. Bound native decoding and image output to 1200px, preserve aspect ratio and show contain previews. Web processing also rejects picker results above 20 MB or 25 megapixels. Target 300 KB client JPEGs to leave headroom under the 500,000-byte server limit. Use Expo 58-compatible image-picker 58.0.10, image-manipulator 58.0.16 and file-system 58.0.15; module APIs and native decode bounds were checked against [ImagePicker](https://docs.expo.dev/versions/latest/sdk/imagepicker/), [ImageManipulator](https://docs.expo.dev/versions/latest/sdk/imagemanipulator/), [FileSystem](https://docs.expo.dev/versions/latest/sdk/filesystem/) and installed typings. Request camera only for capture, use the system photo picker, and remove broad media and microphone permissions at this milestone. Calling integration must add its own consented microphone policy later.

Require fresh accuracy/consent after edits and fresh address confirmation after address changes. Retain the card-side declaration inside encrypted identity for review. Upload under a bounded 90-second client request; an ambiguous result disables immediate submit and offers explicit status refresh, with no automatic retry. The server admission lock and transaction remain authoritative. Refresh profiles on focus, discard stale request generations and dismiss to existing routes so returning from submission cannot preserve an editable pending profile or duplicate navigation history.

## DEC-026 Serialized checks on the development PC

This 16 GB Windows machine reached 243 MB free RAM when Studio sync, native compilation, emulator, Metro and browser tests ran together. Build first, then browser checks, then reopen the emulator/Studio for native integration. Pause only verified project processes, preserve app data and reopen the requested preview. Keep native builds for dependency/configuration changes; ordinary JS changes use Metro. No cloud build or paid hardware/service was introduced.

## DEC-027 Scoped atomic review

Expose no client review RPC. A trusted endpoint must verify the reviewer and AAL2, then invoke the restricted transaction with that derived identity/assurance result. The transaction rechecks the active campus-specific university-admin assignment and catalog, denies self-review and cross-campus access, locks authorization rows during the decision and atomically updates profile/request/decision/audit. A system-admin assignment manages authority rather than automatically reading private identities across campuses. Use fixed actionable rejection codes, mapped to student-facing text, and log only codes. Confirm identity consistency, enrollment, email, address evidence, current card and readability explicitly; do not imply a paid/official identity-registry check. Set expiry from authorized enrollment/card records, not a hardcoded promise of permanent approval.

Record a 30-day raw-evidence deletion deadline and an appeal-hold field. This records retention eligibility only; a separately authorized cleanup worker must perform and audit deletion before pilot release. Idempotent operation IDs cannot override a completed decision, and role revocation still applies to retries.

## DEC-028 Verified staff assurance at the HTTP boundary

Require both online `auth.getUser(token)` and cryptographically verified `auth.getClaims(token)`. Match the current user, configured issuer, authenticated role/audience, token time bounds and session ID; require `aal2`, a verified TOTP factor on the current account and the signed `mfa/totp` method. Pass only the derived reviewer ID and trusted MFA result to the existing service-only transaction. Never trust decoded JWT content, user metadata or client-supplied authority fields. Keep the request bounded, allowlist rejection codes and return no underlying Auth/SQL exception. The decision endpoint does not serve private evidence; its future viewer must have its own current authorization and audited access.

This follows the installed Supabase 2.120.0 SDK implementation and official [getClaims documentation](https://supabase.com/docs/reference/javascript/auth-getclaims), [MFA guidance](https://supabase.com/docs/guides/auth/auth-mfa) and [JWT claim reference](https://supabase.com/docs/guides/auth/jwt-fields). Real-provider MFA testing remains required in addition to local signature and SQL policy tests.

## DEC-029 Expo 58 multipart files

Use Expo File objects on native and processed Blob objects on web for verification multipart uploads. The installed Expo 58 runtime replaces global fetch; its converter rejects legacy URI-only RN FormData parts. Validate native files remain inside owned app cache and exist with the expected bounded size before appending them. Do not switch the whole app to a legacy fetch implementation to accommodate one upload. Keep the separate upload timeout, private evidence policy, no automatic retry and server byte validation unchanged. Regression checks execute the installed Expo serializer rather than assuming browser FormData proves native compatibility.

## DEC-030 Startup privacy barrier

Private drafts do not survive app-process termination, so clear SDK picker/manipulator cache leftovers before opening application flows. Limit deletion to individual files inside those exact app-cache directories, with ownership checks; do not recurse, access external media or clear auth storage. Fail closed with retry on unexpected entries or I/O errors. Mark the process prepared only after a successful sweep, and do not run it on foreground changes while an in-memory draft may be active. Browser object URLs need no filesystem sweep. Local cleanup does not replace hosted interrupted-upload reconciliation or reviewed-evidence retention.

## DEC-031 Staff TOTP client lifecycle

Use the existing Supabase MFA APIs and installed SVG renderer; introduce no new service or native dependency. Only active owner-readable assignments expose the staff entry; user metadata never supplies authority. Client assurance state controls UI only, while privileged server endpoints independently verify signed AAL2, the current TOTP factor and campus assignment. Keep QR/key/code data in memory, suppress underlying SDK exceptions and clear setup state on navigation, success and account changes. Do not use an external QR service or put setup material in URLs, persisted drafts or logs.

Restart only explicitly selected, unverified SathChalo enrollment factors after checking current factors; do not automatically remove a verified or unrelated factor. Async operations use focus generations/tickets so late results cannot restore discarded setup state. Recovery returns to the existing support route. Browser fixtures use well-formed synthetic JWT encoding for client parsing without pretending those signatures authorize server requests.

## DEC-032 Audited private review reads

Keep queue, identity material and document metadata behind service-only RPCs. Authorize active university-admin scope against the matching pending application and active catalog, deny self-review, and lock profile/request/assignment in the review transaction's order. Return an explicit denial rather than raising after inserting its audit so the denial record commits. Log fixed action/reason codes only. Queue responses omit identity and file paths; identity ciphertext and canonical paths go only to the trusted Edge endpoint. The endpoint must verify signed TOTP AAL2, decrypt there and proxy each document request under current authorization; no client decryption key or reusable public evidence URL is introduced.


## DEC-033 Private review proxy and short display leases

Reuse the decision endpoint's online-account and signed-TOTP verifier, returning a verified JWT expiry alongside the server-derived account ID. Authorize each queue/application/document operation with the audited campus RPCs. Decrypt owner/version-bound AES-GCM only in the server handler and return a normalized whitelist. Reject forged authority fields, arbitrary Storage paths, malformed metadata and oversized bodies. Proxy canonical private documents as bounded binary responses with no-store headers and a generic inline filename; no public/signed URL, client key or ciphertext is returned. Display leases last at most 30 seconds and never outlive the verified token; reject downloads/decryption that finish after expiry. Client navigation/background/expiry clearing and no-disk preview rendering remain required in the upcoming UI task.


## DEC-034 Staff review client privacy and decision handling

Use one account-keyed staff-review route with in-memory queue/application/document stages. Abort operations and erase private state on blur, background/pagehide, expiry or authorization denial; generation checks discard late responses. Document data URIs avoid filesystem downloads and persistent URL/image caches. Encode bounded bytes without browser btoa so the same code works in Hermes; verify all byte values/padding and the 500 KB cap against standard Base64. The display lease is at most 30 seconds, not a reusable permission token. Every server operation still checks signed TOTP and campus scope.

The server generates a decision operation UUID when opening an application, avoiding a new native crypto dependency. Keep it with that in-memory review, serialize taps and send one exact decision. An approval needs all six confirmations, complete applicable evidence and an explicit university-record future validity date ending in Pakistan time. Resubmission records a rejected request with an allowlisted actionable reason. Only an exact matching server success can show Decision recorded. Unknown outcomes/conflicts clear private state and require queue reconciliation; no automatic decision retry, optimistic approval or invented notification is permitted. Live staff-provider testing remains a separate acceptance step.


## DEC-035 Driver/vehicle drafts and eligibility

Keep licence class/expiry and non-sensitive vehicle description/capacity in owner-readable RLS tables; licence numbers, registration identifiers and evidence belong in the upcoming encrypted private application. Do not expose a normal client or service-role table mutation path. Authenticated draft RPCs derive the account and active campus from its currently verified student profile, serialize through profile/credential/vehicle locks and emit fixed audit codes. A material edit invalidates the affected approval immediately. Freeze pending/revoked/suspended records; do not permit an owner edit to bypass staff action. Separate driver approval and reviewed vehicle category/capacity from student approval.

Eligibility checks actual validity on every use, including Pakistan end-of-day licence expiry, active catalog and matching tenant snapshots. No scheduled job is needed to deny an expired licence. The helper is private; the owner-facing boolean cannot inspect another driver's eligibility. Future publish/booking transactions must acquire the documented locks before checking it to prevent revocation races. Conservative pilot limits are three current vehicles per driver, one motorcycle passenger and eight car passengers maximum; staff must approve the actual capacity/class from evidence, never infer legal eligibility from those limits or text formatting. No official registry validation is claimed.


## DEC-036 Bound encryption for private driver evidence details

Reuse the existing server AES key with independent random nonces and a distinct driver-details AAD domain containing key version, authenticated account, server-owned vehicle and admitted application UUID. This prevents copying a sealed licence/registration payload between vehicles or requests. Keep licence number, plate and registered owner encrypted; retain licence class/expiry inside the sealed snapshot too so the upcoming transaction can bind reviewed evidence to its metadata. Require explicit accuracy, licence ownership, vehicle-use authorization and consent, with a version/time sealed into the payload. Format/date checks are only input validation, never registry authentication. The current helper is server-only and must not be opened until independent MFA/campus/application authorization succeeds.


## DEC-037 Private driver upload transaction

Keep driver request status/readable metadata separate from private sealed licence/registration fields and document paths. Use a distinct driver/request prefix inside the existing private 500 KB JPEG/PNG bucket. Require both licence sides, registration evidence and a vehicle photo, matching approved D02/D04/D05. Admit under profile/credential/vehicle locks with server UUID, metadata versions, cooldown/hourly budget and short expiry. Recheck scope, ownership, validity and versions before finalization so an intervening edit/revocation cannot attach evidence to a changed vehicle.

Finalize request, ciphertext, document metadata, pending states and audit atomically. Preserve student/passenger approval while driver approval is pending. Retry only the same bound payload idempotently; never overwrite a submitted request. The endpoint must ask the transaction for abort permission before deleting a failed attempt's canonical objects; an uncertain commit is not deletion authority. Existing ride/booking revocation handling and reviewed-evidence retention must be integrated before release. The database receives ciphertext and trusted validated Storage metadata; upcoming HTTP code still must verify Auth, declarations, actual image bytes and sealed metadata matching the admitted snapshot.


## DEC-038 Driver HTTP admission and image boundary

Reuse the proven bounded multipart reader and strict image decoder/metadata stripper. Driver uploads are capped at 2.1 MB total and 500 KB per required image; reject duplicate/unknown fields and private JSON extras before admission. Verify the confirmed account online, then derive user scope only from that account and the vehicle ownership admission transaction. Match the sealed licence class/expiry to the admitted snapshot. Generate canonical paths from the server request/kind and normalized image type, never original filenames or client paths.

Use existing server encryption configuration; registered-owner text stays optional so no extra mandatory field is introduced beyond approved D02/D04. Preserve ambiguous uploads for reconciliation unless trusted abort explicitly permits removal. Never print raw exceptions, identity, headers or Storage paths. Normal authentication permits submission only; staff MFA and active campus scope are still required for private inspection/approval in the upcoming driver-review endpoint.


## DEC-039 Separate, scoped driver approval

Use a service-only transaction with the same current campus/MFA/no-self-review rules as student review, plus a currently verified student and matching driver/vehicle application snapshots. Recheck current licence expiry and actual stored evidence at approval. Record explicit manual licence identity/current/class, registration, vehicle-match and capacity confirmations. Permit only reviewed vehicle categories; cap approved seats at the request and allow a conservative reduction. Do not infer a legal vehicle class from a label or let a capacity edit retain approval.

Update both driver and vehicle permission together with the request/private decision/audit. Keep student passenger approval on driver rejection/pending. Store only allowlisted rejection guidance, not raw identity free text. Require exact idempotent payloads under current authority; retain the 30-day deletion deadline/appeal hold metadata for the future worker. The trusted HTTP layer still must validate signed TOTP AAL2 and derive the actor before invoking this transaction. No normal client approval grant or direct private decision-table access is introduced.


## DEC-040 Real provider contract and conservative preview clocks

Keep user-facing Approved wording distinct from the canonical verified API/database state. Translate at the client boundary, serialize future expiry to ISO UTC while preserving Pakistan end-of-day meaning, and send required empty checks for rejection. Validate both sides together through the actual client and handler instead of relying on mutually inconsistent mocks.

Supabase documents amr.method as totp for authenticator sessions: https://supabase.com/docs/guides/auth/jwt-fields. Require that object inside cryptographically verified AAL2 claims plus the currently verified factor and online account, never a decoded or user-supplied flag. Invented method names/string-only entries remain rejected. For private display, translate the trusted HTTP Date into a local deadline, account conservatively for its one-second precision and cap at thirty seconds from request start. This tolerates device clock skew without extending the display period. Every subsequent request still independently reauthorizes server-side.


## DEC-041 Audited driver private access

Reuse the student review model with driver-specific state and snapshot checks. Service-only RPCs enforce current student/campus scope, matching pending driver/vehicle/request, no self-review and the trusted MFA result. Keep sealed details/binding IDs and Storage paths behind that boundary; queue DTOs contain summary data only. Denial results commit a fixed audit instead of raising and rolling it back. The upcoming endpoint must independently verify signed TOTP, decrypt bound details server-side and proxy each canonical document without public URLs. Licence expiry blocks approval/driving but does not prevent an authorized reviewer inspecting a still-pending application to reject it.


## DEC-042 Unified driver review endpoint

Use one driver staff endpoint with explicit queue/application/document/decision operations, one signed TOTP verifier and one bounded JSON reader. Actor and trusted MFA never come from JSON. Keep read scope/audits and atomic decisions authoritative in SQL. Decrypt driver details only after authorization and match encrypted licence class/expiry to the admitted snapshot; whitelist client DTOs and proxy canonical files with no-store headers and conservative display leases. Sort permitted categories before SQL so exact retries have stable representation. Preserve canonical verified/rejected wire states and require matching operation results before reporting success. Driver UI must reuse the clock-safe memory/lifecycle handling proven in INT-01; no new secret/provider is required.

## DEC-043 Home access and protected capabilities

The owner's 4 December UX amendment authorizes Home immediately after account authentication, independently of profile/application status. Use three labelled tabs and reusable icon rows. Requests opens the existing private student workflow voluntarily; Account exposes password support. Staff assignments still control workspace entry, and signed MFA remains inside that privileged workflow. Staff-only accounts receive a workspace entry without a student-application prompt.

Read only the account's own name, status and validity plus independently checked staff assignments. No identity evidence or auth metadata grants portal capabilities. Refresh on focus/foreground, clear snapshots on blur/account change, ignore obsolete responses, bound loading to ten seconds and keep navigation usable after errors. Presentation clocks update at approval expiry. No profile/role writes happen on entry. Keep unfinished ride and driver actions disabled with a truthful availability note. No migration, credential, provider or backend-policy change is needed for this task.

## DEC-044 Driver onboarding boundary

Connect the existing verified-student-only draft RPCs and driver upload endpoint through a voluntary Requests flow. Driver application metadata is saved only when the user confirms consent and submits; preparation and previews do not write approval/role fields. Keep licence number and plate in the encrypted private payload, never owner-readable metadata. Use explicit passenger-capacity conversion from a total-occupants selector. Validate real calendar dates and Pakistan end-of-day expiry, while retaining server authority for current identity, campus, licence and vehicle eligibility.

Use the proven shared native/browser photo transport with four driver-specific kinds and canonical form names. Keep student and driver document allowlists separate. Ignore obsolete reads and picker completions; clear owned caches/private fields on leaving, backgrounding and submission. Preserve the draft during an intentional system-picker round trip. Treat unknown metadata/upload outcomes as uncertain and require a status refresh before retry, avoiding accidental duplicate vehicles/submissions. No new dependency, service, key, migration or billing change is required.

## DEC-045 Shared secure staff-review lifecycle

Reuse the proven student-review controller and memory-only binary transport for the driver workflow, with separate driver DTOs, document allowlist, checks, rejection reasons and decision serializer. Keep signed-MFA and campus authorization exclusively server-side. Whitelist displayed application fields; discard binding IDs, ciphertext, paths and unknown fields. Driver approval requires all six checks, the actual vehicle category, and reviewed capacity within the submitted bound. Total occupants is presentation; canonical payload capacity counts passengers. Approval sends verified; rejection sends an empty checks object and no approval fields. Both require exact operation/status confirmation.

Preserve expiry, foreground/focus cleanup, abort/generation guards, revocation clearing and uncertain-decision reconciliation. An expired licence may be inspected/rejected but cannot be approved. Keep private licence/plate masked until deliberate inspection. The normal Staff Back action returns Home; explicit recovery still opens password/account support. No backend migration, policy, endpoint deployment, credential or cost change accompanies this client task.

## DEC-046 Resume staff reviews without retaining private previews

Keep the private display lease at thirty seconds maximum; separate sensitive view state from the reviewer's non-sensitive choices. Pause inline without changing stage. Explicit resume rechecks current online/signed MFA and SQL campus authorization, reloads private material, and obtains a fresh decision operation UUID. Preserve choices only for an unchanged opaque server revision; changed/missing revisions reset them. Never resume/retry an ambiguous in-flight decision. Leaving or authorization denial clears both state groups.

Generate revisions by canonical JSON and HMAC-SHA256 using an HKDF-derived, domain/key-version-separated server key from existing encryption configuration. Bind reviewer and student/driver domain; no raw private digest, new secret or client authority. This is only a change detector. Web Crypto's HKDF deriveKey parameters are defined by the [W3C specification](https://www.w3.org/TR/webcrypto/#hkdf). No private identity/image is retained after the display lease or written to persistent draft storage.

## DEC-047 Publish immutable rides through protected RPCs

Use RPC-only rides/pickup tables with RLS and no direct API-role grants. Publication takes a client operation UUID but derives actor and tenant from auth.uid/current approved profile. Match existing profile/directory/credential/vehicle lock ordering; check current and departure-covered approvals, reviewed capacity, finite time, whole two-decimal PKR and one-to-eight distinct public landmarks. The eight-landmark limit bounds the manual waypoint payload for the development pilot. Coordinates are optional for the authorized no-routing fallback, strictly paired numeric latitude/longitude, and excluded from discovery. No private home-address/evidence source is joined. SQL cannot infer whether a user-entered label is a residence; the later UI must explicitly request public meeting landmarks.

Private publication receipts store normalized terms, serialize same-owner exact retries under the profile lock and reject reuse with changed terms. Canonical UTC departure makes retries independent of session time zone. Recheck current authorization before replaying success. There is no route/time/contribution editing RPC; future material changes require cancel/rebook. Store a reviewed-capacity snapshot and enforce internal seat bounds; discovery independently checks current vehicle capacity and approvals.

Discovery is a bounded, explicit same-campus display DTO with stable time/id ordering and literal destination filtering. It excludes expired/unapproved/full/self/cross-campus rides and does not expose identity/contact/plate/coordinate fields. This is ordinary eligible list discovery, not AI ranking, routing or a booking permission. Atomic seats, lifecycle, notification outbox and mobile integration follow in separate tasks. No new service/configuration or spend is needed for this layer.

## DEC-048 Atomic booking and notification commit boundary

Use RPC-only bookings with composite ride/driver and ride/pickup foreign keys, a no-self constraint and a partial unique active-passenger index. Pending requests do not reserve. Granting operations lock participant profiles in UUID order with non-upgrading shared locks, then directory, credential, vehicle, ride FOR UPDATE and booking. They recheck current and departure-covered eligibility after waits; acceptance decrements once. This ordering follows the [PostgreSQL locking guidance](https://www.postgresql.org/docs/17/explicit-locking.html) and is tested with real independent connections.

Private actor/operation receipts bind action, target and payload. Cross-ride unique conflicts roll back the whole losing transaction. Replay returns the booking's current status so an old acceptance/request cannot resurrect a cancellation. A fresh operation is required to rebook a closed request. Cancellation releases a previously confirmed seat only before departure; repeated cancellation never adds seats/events. Permit original participants to withdraw, and original drivers to reject, after verification expiry/revocation: these operations only remove access and return a minimal status DTO. They do not allow new booking, driving or private reads.

Persist minimal per-recipient notification rows and a private retry outbox in the same transaction as state/seat/audit changes. RLS plus column grants permit owner-only notification reads; no direct writes or worker/service grants yet. The upcoming dispatcher must read committed events through an authorized server boundary. No push delivery is claimed.

Concurrency harness: an existing Docker installation runs a fresh temporary official [PostgreSQL image](https://hub.docker.com/_/postgres), pinned by tag/digest, with network none, no published ports/host mounts and tmpfs data. The fixture is wholly synthetic and never accepts a hosted connection/configuration. Remove only the container created by this run. No new Node dependency, app provider, key or paid resource is needed.

## DEC-049 Trip closure and participant reads

Keep lifecycle actions explicit and driver-owned. Cancellation closes open rides and all active bookings atomically; start expires pending requests and retains confirmed seats; completion marks confirmed bookings completed without resetting utilization. Granting a start requires locked, current, matching approved participants and driver/vehicle. Collect active profile IDs in UUID order before the existing lock sequence, then detect newly confirmed profiles after acquiring the ride lock; fail safely for a refreshed review if the protected set changed. Closing an existing trip after expiry removes access and returns no new privilege.

Notifications deduplicate by recipient/booking/event type so confirmation and ride-start events both exist even when booking status is unchanged. Operation receipts return current state; resolver requires an explicit operation domain to avoid ambiguity across publication/booking/trip receipts. Bounded participant/history DTOs expose no identity/contact/document paths or other passengers' bookings. Historical ownership does not grant discovery or communication privileges. Mask a passenger's display name when current scope/verification no longer matches.

## DEC-050 Mobile ride boundary and safe recovery

Wire the approved ride flows through existing authenticated RPCs; keep portal entry voluntary and protect each action server-side. Use the existing three tabs with Home entry points, focused publication/pickup/confirmation stages and real-data-only cards. Manual public landmarks are the approved no-map fallback. Do not copy illustrative routes, sample ratings/plate, distances or Figma example people into app data. Use the existing icon library and surface/type/spacing tokens. Preserve the P06 -> P07 -> P08 primary pickup progression on narrow phones.

Whitelist DTOs and mutation inputs, bind the current account, use server-owned scope/capacity/agreed fare and generate operation IDs with the installed [Expo uuid export](https://docs.expo.dev/versions/latest/sdk/expo/#uuid). No new dependency or secret. Block repeat writes after unknown outcomes; retain an in-memory operation ID/kind and explicitly resolve its owner-scoped result, then re-read current data. Clear participant snapshots on lifecycle/authorization changes and ignore late reads. Definitive mutation failures clear stale actionable data; never report optimistic acceptance. Leaving/restarting loses in-memory preparation, so users must check My trips before preparing another uncertain publication. Persistent drafts and automatic write retries are not added.

PostgREST returns explicit transaction rollback and invalid-state SQL errors as HTTP 500. Recognize only matching HTTP 500 + SQLSTATE 40001/55000 as definite failures that permit a refresh; keep gateway/transport/malformed responses uncertain and never retry automatically. This follows the [PostgREST error mapping](https://docs.postgrest.org/en/stable/references/errors.html#http-status-codes) and has dedicated one-call unit coverage.

## DEC-051 Editable fuel-share estimate

Calculate distance/efficiency times entered fuel price, divided by expected occupants including driver. Accept explicit positive bounded decimal inputs, with integer-cent rational half-up rounding; do not fetch or imply a current fuel price. The suggested price is editable before consent/publication. Preserve driver-entered assumptions for the review screen only, and invalidate them when route, vehicle or offered seats change. Existing immutable published/booking terms remain authoritative. This satisfies the calculator with no paid service or additional provider and does not imply routed distance, ML prediction or payment.

AI-01A: keep eligible candidate selection authoritative in PostgreSQL and shared with the ordinary list. Do not rank a prematurely limited candidate pool. Rating .5 is an explicit unavailable-data neutral factor; waypoint-word similarity is not physical proximity. Coordinate distances are public-point straight lines, never road routing. No ML/API spend.

AI-01B: the mobile client validates the public ranking DTO and formula within its documented rounding precision. Fall back only for read/scoring availability; approval/input/account failures surface directly. Keep preferences transient and voluntary; no saved commute history or demographic inference.

MAP-01: use free MapLibre 11.5.2 on the existing compatible native stack. Apply the owner's restricted public map key only to direct MapTiler HTTPS resources; do not mix browser origins with the Android User-Agent restriction. Keep web/manual landmarks working without maps. Public pins require explicit confirmation and name edits clear them. No GPS/home inference, route-detour claim or paid routing. Preserve the official logo's original dimensions and expose data attribution through a 48dp control. Suppress raw map resource/error logging.

Windows build follow-up: Gradle worker count alone does not cap Ninja compiler processes. Add CMake compile/link job pools (2/1 per native project) alongside existing path/cache controls, so later native builds do not saturate RAM while Studio/emulator run. Final build/manifest verification is recorded in TEST_REPORT.

Dependency hygiene: update the existing @expo/fingerprint minimatch override from 11.0.9 to patched 11.0.10 for GHSA-3924-r96c-gp9w; retain Expo 58.1.0. npm audit reports zero known vulnerabilities after install. Source: https://github.com/advisories/GHSA-3924-r96c-gp9w (checked 5 December 2026).

MAP-01 integration fix: resolve @expo/metro-config/babel-transformer using Node createRequire from the installed Expo package, then compose the existing SVG transformer. Deduplication may move the package under Expo; hardcoded root resolution returned null and broke lazy JS chunks. Test the real SVG and native SDK JavaScript, not only resolver names. The native attribution dialog initially exposed only renderer credit, so the 48dp info action now explicitly includes MapTiler/OpenStreetMap copyright with their official links.

MAP-02: keep coordinate DTOs separate from ordinary discovery. Recheck eligibility for requested ranked IDs and current/original-campus scope for history maps; never derive public pins from verification. Unmount the modal read controller on close to abort obsolete reads. Dashed connectors represent only ordered public points. Optional routing access returned a valid route; prioritize private communication before optional directions UI.

CHAT-01: Supabase caches private-channel RLS for a connection, so broadcast only empty refresh hints on owner-scoped private channels; fetch message bodies through fresh database authorization under current actor/directory locks. Blocking stops new sends in both directions while original authorized history stays readable. Current/campus-revoked actors cannot read. No direct message-table access or client channel publishing is granted. Persisted text uses authenticated TLS/database controls, not E2EE. See https://supabase.com/docs/guides/realtime/authorization and https://supabase.com/docs/guides/realtime/broadcast (checked 5 December 2026).

CHAT-02 (5 December): keep Home/Requests/Account as the portal navigation and add a Messages action plus booking-linked conversation links. Reuse approved M01-M04 appearance; virtualize bounded history and keep composer outside it. Reauthorize content on every refresh; private transport carries hints only, with 15-second foreground reconciliation for missed hints/time-based eligibility. A send response failure keeps a route-memory UUID/body and requires explicit same-ID retry if history cannot resolve it. Do not persist message drafts or introduce an offline write queue.

NOTIF-01 (5 December): surface the existing minimal owner events through an icon-only Home bell and approved Q05 list. Keep event text generic and role-neutral, with no message bodies, names, phone or identity fields. Use server timestamps plus UUID keyset cursors, preserving timestamp microseconds, and outbox revision for conditional acknowledgment. Serialize acknowledgment on the notification row so a newer message stays unread. Reuse private empty hints and bounded foreground reconciliation; show at most four recent pages (100 events) per screen session. Push dispatch remains separate.

CALL-00 (7 December): use pinned current LiveKit 3.2/WebRTC 150 native integration with the approved Expo 58/RN 0.88 build. Register globals lazily in the native platform module; use a browser no-op and defer actual call admission/media capture to the protected lifecycle. Disable screen sharing, background camera and recording. Initial native smoke uses only receive-only local offer creation, with no room or capture. Preserve the prior verified APK for rollback.

CALL-01A (7 December): reuse ordered booking eligibility locks, then a pilot-wide call mutex, to enforce one call per participant across rides with consistent revocation ordering. Tokens and provider identities are excluded from signaling DTOs. Use immutable operation references and current-state receipts, with separate owner reconciliation. Bound invitations to sixty per UTC month and three per minute per caller. A private disabled switch and fresh cleanup-worker heartbeat gate every new call/acceptance; expose no callable media until autonomous provider cleanup exists.

CALL-01B (7 December): prepare/sign/confirm server-only tickets after recipient acceptance and recheck current authority before returning access. Use pseudonymous p0/p1 identities and twenty-second microphone/camera-only room grants. Enforce two concurrent pilot calls and reserve thirty seconds inside the five-minute cap for cleanup. Explicitly revoke both provider identities and delete rooms, repeating for twelve minutes because provider-refreshed tokens outlive initial admission. Scheduler/worker health gates admission. Managed pg_net table grants cannot be sealed by project postgres, so use expiring dispatch proofs rather than permanent secrets in its queue and verify net is not an exposed API schema. See CALLING_SETUP.md. Official sources checked 7 December: https://docs.livekit.io/frontends/reference/tokens-grants/ , https://supabase.com/docs/guides/functions/schedule-functions , https://supabase.com/docs/guides/database/vault .

CALL-02 (8 December): use one ref-counted private owner channel across foreground consumers, rather than duplicate topic subscriptions. Keep media/operation state in account-keyed memory, retain exact write references, use server time with monotonic elapsed time and stop capture on background/account exit. Preserve approved centered identity/spacing and contain video proportions. A green fixture suite does not establish live media: leave the server gate disabled after the failed paired attempt and resume diagnosis before enabling. Isolate Deno test files from the mobile TypeScript/lint scope.

CALL-03 (11 December): distinguish initial Android system permission UI from an established call leaving the foreground. Suppress call termination only during a non-aborted permission request with no Room; pause refresh, require active AppState before admission/capture and bound the resume wait to two seconds. Do not exempt live media, change server gates, persist consent, or claim paired calling passes. Native adapter tests cover denial/abort/timeout; web foreground behavior is unchanged.

FCM-00 (11 December): use a dedicated service account with roles/firebasecloudmessaging.admin for server-side FCM HTTP v1, retaining Spark/no billing. Store its key only in ignored local cache then Supabase secrets; never Expo public variables or the mobile bundle. Owner completed setup; local structure/project checks pass. In-app notification fallback remains available while actual dispatcher/device implementation is unfinished.

APK-01 (11 December): build local standalone ARM64 Preview using the release variant with the generated debug certificate; require that test-signing configuration explicitly and keep APKs out of Git/public releases. Compress/extract JNI libraries in Preview only to resolve the observed direct-APK ABI loader failure under emulator ARM translation. Verify signature, bundle, known private credentials, permissions and data-preserving standalone launch. Internal preview signing/launch is not production or physical-media acceptance. Debug workflow remains unchanged. See ANDROID_PREVIEW.md for checksum and reproducible commands.

FCM-01 (11 December): derive token ownership from auth.uid(), retain only a hash of the client's native-secure random-v4 installation proof and never expose stored FCM tokens through app/direct service reads. Serialize registry writes after eligibility locks so transfer, token uniqueness and active-device caps remain atomic. A transferred installation rejects delayed old-owner opt-out; revoked students can still opt out. Gate registration until the dispatcher is ready. Seven-day expiry, two active/four retained devices per account and 120 pilot rows bound abandoned registrations. Payloads/worker/account-switch media behavior are separate next work, not proven by a registry test.

FCM-02A (11 December): use direct FCM HTTP v1 with WebCrypto service-account RS256 assertions and fixed Google hosts; no extra server SDK/dependency is required. Keep OAuth cache only in server memory. Notifications contain generic text plus an empty-content refresh hint, private Android presentation, correct package restriction and short TTL; fetch actual account content after authorization in the app. Ambiguous sends belong to the bounded outbox retry layer, and only an explicit UNREGISTERED result can disable a device. OAuth acceptance is separate from send permission/delivery. HTTP v1 fields verified against https://firebase.google.com/docs/reference/fcm/rest/v1/projects.messages and auth against https://firebase.google.com/docs/cloud-messaging/send/v1-api on 11 December.

WEB-01 (11 December): use Expo CI=1 non-watching mode for long-lived localhost assessment/paired-QA sessions after unknown SSR module IDs reproduced even with --clear. Preserve ordinary web hot reload for authoring; restart review mode after source changes. This uses the existing supported CLI behavior (also visible in installed instantiateMetro.js), not a dependency/node_modules patch or account workaround. Browser sessions remain memory-only. See https://docs.expo.dev/more/expo-cli/ and scripts/web-review.ps1.

CALL-04B (13 December): client call ownership follows an explicit request/accept/join, not mere visibility of an account's active call. A passive second device must not end the first device's call when backgrounded. Clear ownership before best-effort end so multiple platform exit events cannot duplicate it; always stop local capture. No server-authority or timeout relaxation. Two new actual-provider browser cases plus six regressions pass.

FCM-02B (13 December): use per-device versioned delivery receipts so partial retries do not resend successful devices. Serialize callback authorization with claims/finish, then lock notification/outbox/receipt/device in that order. The scheduler uses expiring one-use proofs derived from an encrypted seed; pending proofs survive cold starts. Five-second ticks send no idle HTTP and cap dispatches at 1,600/month and retained receipts at 12,000/pilot. Disabled zero-message warmup proves worker OAuth without enabling app push. Generic call updates open authorized chat and never admit media. See PUSH_SETUP.md for boundaries and provider references.

FCM-03 (13 December): pin Expo notifications 58.1.11 and use direct native FCM tokens. Persist only a native-secure random installation proof, account choice and pending-cleanup marker, never a token. Save the proof before an uncertain registration and bind RPC Authorization to the checked bearer. Serialize registration/opt-out/account changes; invalidated work cannot persist opt-in. Delete the Firebase token and revoke owner registration on logout/opt-out; retry unfinished cleanup without auto-enabling. Use supplied rotation events without fetching recursively. Taps use only an exact generic refresh hint and open the authorized inbox. SDK Android source confirms unregister invokes Firebase deleteToken; no Expo push relay or paid build service.

FB-01 (13 December): derive counterpart/tenant from the locked booking, require completed eligible shared trips for one immutable rating per reviewer, and allow private reports on blocked/closed trips. Exact references/atomic audits protect uncertain retries. A new ranking RPC excludes invalid feedback and exposes only aggregate factors; preserve v1 for older previews. Normalize (average-1)/4, neutral 0.5 without evidence. Keep 48px stars at narrow widths and remove redundant status labels. See FEEDBACK_SETUP.md.

STAFF-04 (13 December): reuse signed online TOTP authorization for every
privileged workflow; campus roles cannot grant global access. Allow a suspended
account to read only its own notices and submit a bounded private appeal.
Serialize and audit decisions/assignments, reconcile uncertain writes by exact
actor references, and never restore an expired student approval. Coordinator
reports use coarse public areas/time groups with at least five students.
Private view expiry keeps the review stage with inline resume; document access
retains its separate stricter lease. See STAFF_WORKFLOWS_SETUP.md.

DISCOVERY-02 (13 December): close mandatory FR-04 origin/window/seats and hard
price/rating/distance discovery gaps. Keep ranking preferences optional and
separate. SQL applies exclusions to all eligible candidates before limit;
new-driver neutral matching is never treated as an earned rating. Public-pin
straight-line distance requires actual coordinates. An unavailable filtered
endpoint fails visibly instead of silently showing unfiltered results.

OPS-02 (13-14 December): private hourly SQL tick with no idle HTTP, random
30-second one-use proof, 120-second lease and per-removal pause/due check.
Delete canonical final-reviewed, unheld raw evidence older than 30 days through
Storage API; confirm object absence before atomic audit and retain metadata.
Serialize holds before row locking; an external deletion in flight cannot be
recalled. Default deletion disabled, no hosted files removed. See EVIDENCE_RETENTION.md.

CALL-05 (14 December): recover foreground call availability reads after a
transient error without reopening a conversation. Retry in five seconds after
failure, refresh successful state each minute and cancel on background. This
is read-only discovery; call writes/consent/server gates remain unchanged. The
new failing-before test and complete ten-case browser run prove recovery.

CALL-06 (14 December): allow four seconds for the single provider room-creation
request, independently of the existing 1.5-second worker/cleanup budget.
Observed partial admissions and a read-only timeout sample motivated this;
a 1.9-second synthetic response reproduces the old failure and passes with
bounded headroom. Keep failover off, no automatic admission retry, twenty-second
tickets/final authorization, unattended cleanup and five-minute cap unchanged.
This server-only correction needs no APK rebuild. Four offline adapter and
thirteen HTTP tests, both endpoint type checks and focused Deno lint pass.

AUTH-07 (14 December): use the pinned Supabase SDK's built-in refresh
coordination instead of its deprecated custom process lock, following the
[upstream migration guide](https://github.com/supabase/supabase-js/blob/master/packages/core/auth-js/migrations/lockless-coordination.md).
Real SDK regressions with synthetic transport reproduce local logout waiting
behind a delayed refresh and duplicate parallel refresh requests. Default
coordination lets logout finish and rejects a late rotated-session write.
Retain native SecureStore, web memory-only storage, explicit foreground refresh,
PKCE, bounded fetch and online restored-account validation. No dependency,
credential, provider, role or server-policy change. All 100 client and four
affected auth browser tests, TypeScript/lint pass. Use one Metro worker in UI
test configurations to bound memory on this PC. Final APK must include this fix.

CALL-08 (14 December): audio fallback uses selective audio subscriptions instead
of continuing to receive the other participant's video. Subscribe audio for
existing, new and reconnected participants; remove listeners on teardown.
Switch a connected room in place after stopping the local camera, preserving
the admission and room so provider departure cleanup does not end the call.
Denied-camera fallback still needs an explicit action and microphone permission.
The voice layout hides video/camera controls; a weak video connection exposes
the same explicit fallback. No automatic capture or new server entitlement.
This follows [LiveKit selective subscription](https://docs.livekit.io/transport/media/subscribe/).

CALL-09 (14 December): cleanup is idempotent and stops audio only after that
attempt requested it. Wait for previous audio shutdown before new admission;
denied-camera cleanup must not stop the next explicit audio fallback. The same
twenty-second setup deadline now disconnects immediately, stops present/late
tracks and shows an error even if a media promise stalls. Native audio startup
checks cancellation before/after configuration. Initial permission denial,
like grant, waits at most two seconds for Android foreground before releasing
its no-room-only permission exception. Abort still revokes that exception
immediately. Four race/deadline/denial cases fail before/pass after; no backend
policy, quota, room authority or time limit is relaxed. This fixes independently
reproduced defects, not a proven explanation for every earlier native failure.

CALL-11: expose the existing Continue with audio action throughout a connected
video call, rather than waiting for the SDK's poor-quality event. The calibrated
128 kbps test safely ended before that warning appeared, leaving no opportunity
for an explicit data-saving choice. Existing in-place audio subscription/camera
shutdown is reused; consent, disabled reconnecting state and all authorization/
timeouts remain unchanged. An actual component-render regression fails before
and passes after, including absence on ringing/voice/already-audio calls.

AUTH-08 (15 December): owner authorizes all valid .edu.pk Google email domains,
not a client-only check or a fixed PUCIT list. Use free PostgreSQL Before User
Created and Custom Access Token hooks. Validate trusted Auth provider/identity
data and verified email, including existing linked OAuth accounts, refresh and
MFA. Never infer app approval from Google metadata; password/TOTP provisioning
is preserved. Public password signup is denied when signup is opened for
Google; authorized Admin createUser is separate. Gate Google off until both
hooks/provider/redirects are configured. New-user capacity uses ten-minute
reservations under an advisory lock because upstream Auth invokes before-create
outside its user insertion transaction. Pending attempts consume pilot capacity;
expired/committed reservations are reclaimed. No managed Auth trigger/table
modification, paid hook, secret in app or new institutional endorsement.

AUTH-08 client: use Expo SDK58 system browser with Supabase PKCE, never implicit
access/refresh tokens in a redirect or a client OAuth secret. Validate the exact
authorize host and callback scheme/host/path, require one code, and refuse
standalone/interrupted callbacks without the initiating flow. PC auth stays in
memory; native verifier/session use existing SecureStore. Hold account UI until
Google completion is validated; Google metadata grants no student/staff role.
Use a separate provider hint only for password-management copy, never authority.
Code candidate is0.1.0-beta.1/versionCode2; generated test certificate and
controlled-beta limitations must accompany distribution.

## 17 December - national catalogue and university email signup

Use reviewed HEC source data with deterministic catalogue IDs and an additive,
repeatable data import; retain the fictional pilot IDs and all existing scopes.
Keep conditional/historical/restricted/study-centre locations inactive. Campus
selection is an account-bound local hint for a new profile, not authority.
The owner explicitly requested .edu.pk email/password self-registration as well
as Google. Use inbox OTP confirmation to avoid device-localhost redirects.
Keep confirmation on and email admission off until an existing authorized SMTP
sender and code template are configured/tested. Preserve the Google hook names,
provisioned staff access, signed MFA claims, campus RLS and shared30-account cap.
No new paid service or mailbox is required; never expose SMTP values in Expo.


## 22 December — beta.6 closeout

Publish the checked beta.6/code7 from source4008a3e as the previously requested
controlled academic prerelease. Reuse its verified same-certificate artifact;
no app source changed after that build. Keep main and draft PR unchanged and
retain prior betas. Final unit131/backend320/affected Auth browser14 and static
checks pass. Record owner-confirmed PC recovery separately from fresh-address
signup, physical OTP and HD/p95/institutional acceptance. Google-origin recovery
sets a SathChalo password, never the Google password. Do not enable unused magic
link/email-change/invite/reauthentication flows, alter live settings, extend staff
roles or introduce stretch scope merely to close the checklist.


## 22 December - owner-approved main handoff

The owner explicitly requests promotion to main and final project documentation.
Finalize README and supersede historical PR-draft gates in the current acceptance
and handoff. Use PR #1 readiness plus a normal merge commit, preserve the genuine
incremental history, retain develop and respect existing branch/check policies.
The merge records source consolidation for the academic beta; it does not close
manual phone/HD/p95/institutional acceptance or authorize backend/cost changes.
The published beta.6 source/artifact stays unchanged. Preserve the separate local
owner setup-guide edit outside this commit.


## 24 December - finish PC-verifiable beta acceptance

The owner cannot test privately, so complete desktop checks without minting
accounts, bypassing MFA/review or inventing phone/inbox acceptance. Validate the
entire public APK through native resume and independent SHA256; retain beta.6
because application source is unchanged. Broad133-case regression exposed stale
test timing, palette and support-read fixtures. Fix those narrowly, retain app
security/deadlines, and rerun all13 affected checks. Report127/133 initial and
13/13 follow-up explicitly, with verified passing coverage of133 unique cases.
Update old operations/recovery/staff milestones using current read-only metadata
and the preserved17 December recovery log. Retain all manual acceptance gates,
free-tier controls, staff expiry and the unrelated local owner edit. Maintain
develop/main through normal commits, pushes and a reviewed PR handoff.

## 28 December experience decisions

- Warm platform map code without hidden maps or bulk tile downloads. Preview fresh
  single-device location locally; accept bounded approximate fixes with city zoom
  and explicit labeling. Do not turn GPS into a pickup or sharing without consent.
- Move secondary conversation/support content into scrolling detail sheets. Keep
  essential errors, restriction reasons, safety guidance and48px actions readable.
- Add explicit session-only recent-trip assistance, using repeated completed own
  trips and explained half-hour windows. No paid model or persistent profiling.
- Separate private call/activity OS channels. Optional weekly local tips default
  off, cancel on logout/account change and may be deferred by Android; no campaigns.
- Preserve HEC baseline IDs/status. Add independently sourced teaching sites to
  exact parents, leaving field/conditional/uncertain records inactive. Aliases/cities
  aid discovery but never change selection IDs or verification authority.
- Use synthetic packaged web QA to avoid Metro compilation/memory artifacts;
  keep development-only preview tests in development and all app deadlines intact.
