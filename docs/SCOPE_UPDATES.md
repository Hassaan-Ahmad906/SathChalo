# Approved scope updates

## 28 December - experience, location and final regression

Owner requests map warming, current-position centering, clearer cards/details
for messaging/support, stronger visual hierarchy, reviewed additional Pakistan
campuses, highlighted free intelligent assistance, background call/message alerts
and app promotion alerts, then final tests and normal main merge. Use explicit
foreground location consent and device-only preview; do not silently publish GPS
as a pickup or send it to search. Warm SDK code without hidden map/tile downloads.
Promotion/tip alerts must be optional and separate from transactional alerts.
Keep no billing, current role/MFA/privacy controls and genuine acceptance limits.
No paid AI, automatic approval, real bulk messages or store publication is added.

## 26 December - expanded staff operations and review escalation

Owner explicitly authorizes campus reviewer -> campus coordinator -> global
system-administrator fallback when the preceding eligible role is unavailable.
Coordinators may assign/revoke reviewers only in their assigned campuses and
review fallback requests; system administrators manage campus staff, member
restrictions and cross-university coverage. Retain MFA, no self-review,
case-bound evidence, campus isolation and audit. Availability means active,
unexpired, eligible assignments, not online presence. Student contact access
must expose published work details only. Account removal means an audited
restriction/revocation; no hard identity/history deletion is authorized.
Add scoped member profiles, actual rating/ride summaries and modern separate
portal tasks. This supersedes the earlier aggregate-only coordinator boundary.

## 26 December - driver-controlled synchronized route

Owner explicitly requests fastest as default, pale alternatives, no passenger
route selection, driver control and the same live route for both parties after
start. Implement within the approved free map services, foreground consent and
campus verification boundaries. This does not authorize billing, traffic feeds,
background navigation or private-GPS transmission to a new provider.

## 25 December: embedded maps, road routes and live trip locations

The owner explicitly requested maps in ride finding/posting/details, shortest
road routing and driver/passenger live locations at zero additional cost, then
said "proceed and implement" after reviewing the proposed approach. This amends
the old no-live-GPS MVP boundary. Retain MapLibre; use OpenFreeMap public styles
for Android/web basemaps and direct MapTiler Free directions where the existing
restricted key is authorized. No proxy, billing or automatic paid fallback.
Implement opt-in foreground sharing for confirmed participants first; background
tracking remains a separate permission/testing decision. Exact positions are
never public discovery data or shared between unrelated passengers. Preserve
student/driver/vehicle approval, campus isolation, blocks and atomic seats.

## 22 December: academic handoff on main

The owner explicitly requests merging/pushing the current project to main and
finalizing its README and project documentation there. This authorizes marking
PR #1 ready and merging develop into main with a normal merge commit, retaining
the genuine incremental history and both branches. It supersedes historical
instructions to leave this PR draft. Keep remaining manual acceptance visible;
source consolidation does not certify physical HD/p95, institutional approval,
production signing or deployment. Do not change live Supabase settings or costs.

## 15 December: reviewer support, profile progress and branding

Owner requests actual contact with the related university reviewer instead
of links to parent application pages; clarified the contact is the campus
reviewer. No real email/phone was supplied. Add explicit work-contact
publication by the current assigned reviewer, preserve staff privacy/MFA and
show students the published campus details with email/dialer actions. No
automatic institutional endorsement, invented office or support ticket system.
Also authorizes aligned profile/step progress, existing-logo use throughout
appropriate app surfaces, startup animation and a concise README explaining
the actual verification and staff workflow. Do not change approval policy.

## 15 December: distinguish account creation from sign-in

Owner reports both welcome actions incorrectly lead to the same login page.
Get started must open a distinct Create account screen using the approved
university Google registration flow; I have an account retains sign-in with
Google or a provisioned password. Both screens offer a clear way to switch.
Use the existing OAuth/domain policy and account-only Home entry; no public
password signup, automatic verification or new provider configuration.

## 15 December: chat and navigation cleanup

Owner requests a correctly fitted selected-tab highlight, minimal loading
instead of technical update text, aligned conversation names/previews/times,
separate message/activity containers, verification help in account support
and balanced student/driver request descriptions with smaller secondary text.
Keep necessary scrolling, accessible targets, essential errors and safety
guidance. This authorizes presentation cleanup of the existing features;
authorization, private messaging and call policies remain unchanged.

## 15 December: first visual cleanup after beta

Owner requests cleaner mobile UI, deeper black/green dark surfaces following
their Figma logos, moderately smaller containers/navigation, less repetitive
instructional copy, no synthetic login placeholder, mobile appearance icon,
purposeful popups/feedback and aligned controls. Also authorizes Figma style
updates and color synchronization. Preserve legible typography,48px minimum
touch targets, necessary privacy/verification/error guidance and existing
feature navigation. Logo variants have different intended placements; do not
crop/tilt/stretch or collapse them into one universal image.

## 15 December: university Google sign-in and beta

The owner explicitly requests completing Google sign-in, restricted to ALL
valid email domains ending in .edu.pk, then a checked installable beta.
This replaces the earlier proposed explicit-domain list. It does not replace
student/enrollment, driver/vehicle verification, campus isolation or staff MFA.
Keep Google Cloud External audience in Testing for controlled beta accounts;
no billing or store publication. A beta must disclose outstanding physical
media/HD/performance and institutional operating acceptance. Existing
provisioned-password accounts remain available. Preserve develop/main policy.

Recorded 1 December 2026 (Asia/Karachi). These explicit user instructions amend V4 where they differ; the original source documents remain preserved.

- **Universities:** SathChalo targets university students across Pakistan. PUCIT is the project team's institution and a sample context, not a hardcoded eligibility rule. University/campus identity must be represented as data, with separate authorized reviewers and isolation at the correct university/campus boundary. Selecting an institution never grants student or staff approval. Public national targeting is not a claim that every institution is already onboarded or officially endorses the service. The synthetic pilot remains capped at 30 accounts, 50 rides and 100 bookings.
- **Appearance:** Light, Dark and Use device setting are required. Reuse semantic colors and preserve text/control contrast. Keep theme choice separate from authentication or identity information.
- **Spacing:** The existing Figma screen spacing is the reference. The user clarified that the implemented app became too compact. Preserve 16 px section gaps, 24 px page margins, readable labels and at least 48 px touch targets. The later UI review explicitly requests hidden scrollbar indicators; keep necessary touch/keyboard scrolling rather than squeezing or clipping content.
- **Visual refinement:** Use centered icon controls for familiar actions such as appearance, with accessible names. Remove redundant instructions, group related inputs, reveal password-change fields only after sign-in, and use restrained surface shadows. Keep imagery proportional, upright and uncropped, including the browser/app mark. Retain useful navigation labels and essential verification/error guidance.
- **Calls:** Center caller avatar/photo, name and call status. Support an image when a suitable profile image is supplied and initials when unavailable; never use verification evidence as a caller image. This instruction does not add a profile-photo upload workflow. Calling still requires the server authorization, participant acceptance, revocation and five-minute controls in V4.
- **Google button:** Use official Google artwork and current button branding. A correct button appearance does not establish configured Google OAuth.
- **Time:** The user reports roughly one and a half weeks remaining. Use a working ten-day plan; freeze features early enough to reserve the final two days for integration/security regression and APK/demo preparation. Keep all mandatory security and booking safeguards; no paid services or unapproved stretch features.

Working priority order: native feasibility and authentication; database/RLS and private verification; ride lifecycle and atomic seats; maps/list fallback and matching; scoped chat/calls/notifications; ratings and minimum staff flows; regression and APK. Time-box provider setup and record actual blockers rather than marking an untested capability complete.

## 4 December: home after sign-in

The user explicitly requested replacing verification-first navigation with a simple signed-in portal. This is an authorized amendment to the approved design: account authentication opens Home for new, pending, approved and restricted accounts. Home, Requests and Account are the primary destinations. Applications and review status belong under Requests; password changes and support belong under Account. Approved students should not be asked to apply again. Use plain language, restrained contrasting surfaces, readable type and comfortable spacing.

Portal access grants no ride, driver, messaging or staff privilege. Retain current verification validity, tenant isolation, private evidence, signed staff MFA and server authorization. Protected actions remain unavailable until eligible and implemented. Do not present unfinished ride/driver interfaces as working, invent activity or automatically approve a test student. This amendment does not enable public signup, configure Google OAuth or change staff-provisioned account creation.

The editable Figma amendment is [section 09](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=81-4159); the existing full ride design remains the future implementation reference.

## 5 December: preserve review progress

The owner requests that expiry must not replace student/driver review with a private-review page and discard their work. Preserve the review stage and non-sensitive choices in memory, while clearing private fields/images at the existing boundary. Explicit resume must reauthorize; changed evidence resets checks, and uncertain decisions require reconciliation. This is a behavior fix using existing components, not a security relaxation.

## 27 December: finishing visual and assistive polish

Owner explicitly requests proportionate login/signup placeholders (superseding
the earlier no-placeholder preference), more aesthetic dark call surfaces,
animation, message/call popups, correct video containment and useful AI features.
Use existing free deterministic commute matching/fuel assistance, without a new
model/provider, invented predictions or broader account privileges. Foreground
banners use authorized generic updates; incoming calls retain explicit consent.
Respect reduced motion, reading contrast,48px controls and private-review focus.
This does not authorize paid services, a main merge or production-readiness claims.

## 27 December: medium sizing and consistent Forward branding

Owner reports oversized text/containers and explicitly requests medium sizing,
while retaining areas that already fit well. Reduce display/heading sizes and
decorative padding; preserve readable15px body text,13px secondary text, native
font scaling, scrolling and48px minimum tap targets. This amends the earlier
component dimensions without changing page margins or functional flows. Use the
already approved Forward logo in appropriate header/startup/launcher/favicon and
GitHub README contexts; retain status icons and partner identity as such. Finalize
README with accurate build availability, staff flow and manual acceptance. No
full application merge or paid service is implied by this presentation request.

## 27 December: README-only publication on main

The owner explicitly answered: Publish only the README update to main. This
authorizes the normal documentation-only PR/merge for README.md and the existing
approved logo reference. Application code stays on develop; no app PR, backend
setting, public release asset or unrelated document is included in that merge.

## 28 December: final academic merge and deferred phone acceptance

Owner requests completing the remaining work, skipping phone testing for now,
merging to main and finalizing the project. This explicitly supersedes the
previous README-only/main restriction for application promotion. Use normal
reviewed merges, retain both branches and publish the checked academic beta with
its known limitations. Do not mark phone/HD/GPS/performance or private inbox/MFA
acceptance passed without evidence. No billing, production service change, real
identity review, deletion or production/store deployment is authorized.
