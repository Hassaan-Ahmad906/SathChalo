# UI implementation record

Historical slice APP-01a recorded the initial entry UI. Current implementation and evidence are in PROJECT_STATUS.md and CURRENT_REPORT.md; later sections supersede earlier limitations.

## UI-05: home portal amendment - 4 December 2026

The user authorized Home after authentication with self-paced applications inside the portal. Routes /home, /requests and /account use a common screen, semantic Light/Dark surfaces, 24 px page margins, 16 px gaps, 15 px body/navigation text, centered Lucide icons and at least 48 px touch targets. The three-tab navigation stays outside scroll content. Small screens and larger text retain necessary touch scrolling with hidden indicators; content is never squeezed to avoid scrolling.

Home presents a restrained community welcome, one actionable status row or approved badge, a truthful unavailable ride card, and expandable guidance. Requests opens the existing student profile/private submission/status flow. Account keeps profile, request management, password support and sign-out separate. No invented rides, activity counts or provider state are displayed. Staff-only users get the assigned workspace entry without a student-application prompt. Login/root restoration routes to Home; private form validation, draft discard/cleanup and server gates remain intact. Status offers Back to home, with refresh secondary. The Figma amendment/frame IDs are in UI_BASELINE.md.

## DRIVER-01: private driver onboarding - 5 December 2026

Requests now opens /driver, implementing approved D01-D07 as a voluntary overview, licence, vehicle, review/consent and status flow. Non-approved students can read requirements and return Home; current server student approval is required before driver draft/submission RPCs. The existing profile/campus cannot be changed through this form. DD/MM/YYYY input converts strictly to an ISO date with Pakistan end-of-day validity. Total occupants includes the driver; the server receives passenger capacity one less. Cars support up to eight passengers; motorcycles one. Class is entered as printed on the licence and is manually reviewed.

Reuse Field, SelectionField, FormCard, EvidenceTile, source/preview dialogs, checkbox and footer actions. Shared photo components accept a separate label/type without adding driver kinds to the student API allowlist. Native/browser photo processing and disposal remain unchanged. Licence number and plate are private, masked inputs; no identity data is persisted in browser storage. Review uses two editable summary cards and consent rather than repeating all fields/photos. All steps start at the top, with hidden scroll indicators and necessary scrolling retained.

Own metadata/status and latest review guidance are read with account filters. Approved eligibility is checked by the existing server RPC. Only consented submission writes the whitelisted licence class/expiry and vehicle metadata; private number/plate and four processed photos go to the encrypted Edge endpoint. No owner/campus/reviewer/status authority is sent. Unknown outcomes require refresh and never auto-retry; obsolete responses, leaving/backgrounding, discarded drafts and photo replacement clear owned private resources. System-picker return preserves the active draft. Pending/rejected/approved/restricted/error states remain inside the portal. Driver review client is the next task.

## STAFF-03: campus driver review - 5 December 2026

Staff workspace exposes Review driver applications only after the existing assignment/authenticator flow. /staff/driver-review reuses the secure review stages for queue, application, private evidence, manual checks, confirmation, resubmission and cleared/recorded states. Approved U08/U08C and related evidence/reason frames remain the design reference. Licence and plate start masked; private fields are shown only after deliberate inspection. Readable class/expiry, vehicle and total occupants are grouped in shared cards. Six manual checks, permitted licence categories and reviewed total occupants are required to approve. Expired licences/missing evidence block approval while resubmission remains available.

All stages reset scrolling to the top and keep footer actions in reach. Light/dark semantic colors, shared fields/buttons, 15 px body text, centered icons and minimum touch targets are retained. Private images fit without cropping and use the shared enlarge/pan view; no download/public URL action exists. Returning, expiry, backgrounding and authorization denial clear display references. Confirmation/reason text distinguishes driver from student approval. Back from the staff workspace now returns Home, with password recovery secondary. The API/SQL remains the authority for scope, current TOTP, no-self-review, snapshot consistency and atomic updates.

## Source frames

| Screen | Figma reference | Implementation |
| --- | --- | --- |
| Welcome | [A01, 4:107](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=4-107) | app/index.tsx and src/features/onboarding/WelcomeScreen.tsx |
| Sign-in entry | [A02, 4:143](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=4-143) | app/sign-in.tsx and src/features/auth/SignInScreen.tsx |

High-fidelity Figma design context and screenshots were retrieved for both frames before implementation. Generated web/Tailwind reference code was adapted to React Native components and StyleSheet; no Tailwind dependency was added. Tokens live in src/theme/tokens.ts. Button, field, banner, screen and text primitives are reused.

## Static asset provenance

All six individual SVG assets were downloaded from the design-context asset sources to assets/figma. No complete-screen image is used by the app. Temporary Figma URLs are not used at runtime.

| Local asset | Design slot | Intrinsic dimensions |
| --- | --- | --- |
| welcome-route.svg | A01 editable route illustration, 4:122 | 345 × 285 |
| shield.svg | A01 verification reminder, 3:40 | 24 × 24 |
| chevron-left.svg | A02 back button, 3:25 | 24 × 24 |
| info.svg | A02 verification banner, 3:83 | 24 × 24 |
| lock.svg | A02 staff access row, 3:79 | 24 × 24 |
| chevron-right.svg | A02 staff access row, 3:22 | 24 × 24 |

The SVG source geometry is preserved and transformed for native rendering using react-native-svg-transformer. Root SVG width/height are not overridden at call sites. The illustration's wrapper scales proportionally for narrower screens. Manrope Bold and Inter Regular/Medium/SemiBold are packaged locally with the app through Expo font packages; no runtime Google Fonts request is required.

## Platform adaptation

Android uses the actual system status area and safe-area insets. The app does not display a fabricated clock or battery state. Browser preview reserves a small top inset and centers the 393 px reference layout on a desktop. The phone's outer Figma frame radius is design-canvas chrome, not an extra rounded Android application window.

Content scrolls above persistent actions only when its measured height exceeds the available space. Scrollbar indicators are hidden per the latest user review; necessary touch/keyboard scrolling remains available. Overscroll bounce is disabled. Primary buttons are at least 56 px, icon targets 48 px, text inputs 56 px with labels and initially masked passwords. App font loading and a startup error state are present. Browser viewport reduction exercises field access; native keyboard behavior still requires Android validation.

## Compact layout feedback — 1 December 2026

**Superseded by the user's later clarification:** the Figma screens have correct spacing; the app became too compact. UI-03 restores 16 px content gaps and 24 px page margins, original headings and proportional artwork. Do not reduce normal layouts to force zero scrolling. The following compact-layout record is historical evidence of UI-02, not the current implementation rule.

The user requested compact screens without ambiguous scrolling. This rule applies to future screens as they are implemented:

- Keep one clear purpose per screen and primary actions visible; split long forms into focused steps.
- Use compact spacing and shorter supporting copy on short/narrow windows, while retaining readable text and full touch targets.
- Scale decorative artwork before sacrificing space for fields and actions. Preserve the original SVG source geometry.
- Allow indicated scrolling for real overflow, lists, errors, the keyboard and larger system text. Do not clip required content or force every screen into a fixed height.

`useCompactLayout` selects the compact entry composition below 740 px height, below 360 px width or above 1.15 system font scale. Welcome uses a 144 px artwork area; sign-in uses a single-line heading and a shorter verification reminder. At the standard reference size the approved composition remains. The Figma review guide records the same rule: [review guidance](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=22-106).

Welcome and sign-in fit 320 × 640 without vertical content overflow. At 320 × 420, necessary sign-in content scrolls and the 52 px action remains visible. These are Chrome layout checks, not a native keyboard or accessibility certification.

## Functional boundaries

The historical APP-01a restrictions below are superseded for provisioned password accounts by AUTH-01a. Real password sign-in now opens Account support, and authenticated current/new-password changes and local sign-out are wired. Google stays unavailable until configured. Account support preserves the Figma spacing; authenticated account identity replaces the prototype's unused email/roll inputs, while password controls include the current password required for secure provider settings. Enrollment/identity collection belongs to the upcoming private verification flow.

- Both welcome actions navigate to sign-in; back returns to welcome.
- Empty or malformed provisioned credentials show field errors.
- Valid-looking credentials and Google entry currently show a temporary-unavailability message and never create a local verified session or navigate into protected features.
- Staff recovery provides guidance rather than claiming to reset or provision an account.
- No credential is logged, persisted or sent by this unconfigured entry slice.
- Only welcome and sign-in routes exist. Real Supabase authentication and enrollment/driver review remain separate tasks.

## Verification plan

TypeScript, Expo lint, web export, Expo Doctor 20/20 and the five Chrome UI tests passed. Rendered screenshots were compared with Figma; all six local SVG assets and product fonts were checked in their intended slots. A banner text width was tightened to match the reference. Exact evidence and limitations are in TEST_REPORT.md. A browser pass does not prove Android native compatibility or provider functionality.

UI-02 adds two responsive layout scenarios; the updated seven-test Chrome suite, TypeScript and lint pass. Compact screenshots were visually inspected at 320 × 640. The updated Figma review guide was read back and rendered without clipped text.

Android build and emulator/device execution remain blocked until the local Android toolchain is configured. The user's available test environment is this PC; two-physical-phone communication quality remains unverified.

## UI-03: spacing, appearance and caller identity

Light/Dark/Use device setting apply through a shared semantic palette. The Theme control opens accessible appearance choices; the preference is saved separately from credentials (browser storage or native SecureStore). Browser checks verify explicit choices, reload persistence and system changes. Native persistence remains untested. Static original icons retain a light backing when necessary for contrast; their SVG geometry is unchanged.

GoogleSignInButton uses Google's unmodified gradient G and locally bundled Google Sans Medium, with a neutral white button boundary. It is a custom native control conforming to the published Google branding rules; no Google SDK-rendered widget or functioning OAuth is claimed.

VoiceCallView centers avatar/name/status and separates large mute/speaker/end controls. It accepts an HTTPS profile-image URI with initials fallback; no identity-document image is used. /design-review/voice-call provides an explicitly labelled development-only layout preview with local control states, not a connected call. Original call icons are exported from Figma at 24 × 24. Figma's five voice states were centered and a semantic Dark mode plus editable sign-in reference was added at [56:202](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=56-202).

## AUTH-01a: account support

Source reference: [A03, 4:188](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=4-188). Existing Screen, Field, InfoBanner and Button components are reused. Signed-out support explains staff-assisted recovery and cannot change a password. A signed-in account can set a different password with confirmation and sign out; password inputs clear after operations. Duplicate submissions are blocked while a request is pending. No account recovery email is falsely promised. Account-support access does not confer university verification or staff authority.

## UI-04: user-requested visual refinement

The supplied Figma UI-principles attachment was read completely. The app now uses a single sign-in heading, a softly elevated form surface, consistent 48 px icon controls, labelled 56 px fields and an icon-only appearance trigger. Appearance choices use a bottom sheet and close after selection. Password reveal requires an explicit tap. Signed-out support no longer displays an unusable password-change form. Welcome retains the original full, proportional route illustration with shorter copy; call controls are centered 64 px circles with captions below.

Lucide React Native 1.85.0 (ISC license, https://lucide.dev/guide/react-native) supplies named SVG icons using the existing react-native-svg dependency. They inherit semantic colors, replacing the previous fixed-color icons and decorative backplates. Google keeps its official, unmodified logo and custom branding-compliant control. Shadows distinguish surfaces, not text. No complete UI screenshot is used as an asset.

The padded SC app mark is an editable instance of existing branded typography at [62:227](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=62-227); full vector/PNG and transparent Android foreground exports are in assets/branding/sathchalo. Browser title is SathChalo. Supplied caller photos use contain with safe insets; no upload flow was added. Figma guide 22:232 records the latest hidden-scrollbar rule; other approved light-screen spacing is preserved. Installed Android icon, native keyboard and native text scaling still require device validation.

## STAFF-01 Staff authenticator

Reference: [U01B, 10:143](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=10-143). Read the scoped frame metadata, exact field properties and typography, and rendered reference before implementation. Screen/Field/InfoBanner/Button reuse the existing tokens and behavior. The recovery row uses the original local lock/chevron SVGs at their native 24px geometry; only their stroke color was made themeable. Caller, branding and Google assets are unchanged.

Existing-factor challenge follows the approved heading, code field, audit guidance, recovery card and fixed primary action. First-time enrollment adds provider-supplied QR/manual setup with a masked, explicitly revealed key. This image is dynamic private account data, not a committed design asset or externally generated QR. The narrow dark layout retains readable fields and 48px controls. Larger setup content scrolls within the existing screen while the primary action stays available. The verified state currently lists the account's actual staff assignments; the private review queue/viewer is the next implementation milestone.


## STAFF-03 Student review workspace

References: U03 10:240, U04 10:339, U05 10:406, U06 10:456, U06B 10:496, U06C 10:526 and U07 10:561 in the approved Figma file. Scoped metadata and rendered screenshots were inspected before implementation. Reuse Screen, ReviewLinkCard, FormCard, Field, Checkbox, SelectionField, Button and existing semantic tokens/Lucide icons; no static artwork or new dependency was introduced. Campus labels come from authorized data across Pakistan, rather than a PUCIT hardcode. Keep the established 24px page padding, 16px section gaps, readable 15/16px copy, centered icon targets, fixed primary actions and hidden scrollbars. The decision heading and explicit approval confirmation preserve the reference hierarchy.

Private evidence is dynamic server data, rendered in contain mode from a bounded memory-only data URI. Enlarge/fit provides inspection without cropping the source; the enlarged image can be panned/scrolled. No download/export action or persistent document URL is provided. Approval adds the required explicit six-check list and university-record validity date; rejection uses actionable allowlisted guidance. Driver review is still separate and is not presented as available. Empty, denied, loading, expiry, conflict, uncertain and saved states are handled without fake counts or success notifications.

## RIDE-01 Mobile rides - 5 December 2026

Implement approved P02/P03/P06/P07/P08/P09/P12/P13, D09/D09B/D10/D11/D12/D13/D14/D15/D15B/D15C/D16/D17/D18 and Q01/Q01B/Q02/Q04 through shared native screens/routes. Preserve the amended three-tab portal and add Home entry points. The manual landmark/list presentation is the authorized S07 fallback; no illustrative map image, sample ratings, plate or fabricated commute is shipped as live data. Contribution entry is manual pending AI-04; no computed fuel price is claimed.

Figma task session 2f476cfc-d7e4-49a7-9fa8-1a92a03ff7b7 read the existing publication/detail/trip frames and rendered P06/D16 before implementation. Reuse existing components, semantic colors and Lucide driver/vehicle/location/chevron icons, with centered 48 px icon containers and whole-card tap targets. No new image asset, crop, font, dependency or design file. Narrow dark evidence and native results are in TEST_REPORT. Follow P06's enabled Choose public pickup action into a focused P07 stage before confirmation.

AI-04: approved D12 (7:1682) is implemented as a focused calculator from the publication flow; no new visual assets. Figma session 49ead1dc-bcb7-4a07-96dc-df72bf371af6. Existing readable fields/selection/cards/actions and light/dark tokens are reused. Distance/price are explicit estimates; the suggestion remains editable and the main review shows its assumptions.

AI-01B: approved P15 (5:1440) preference-fit explanation is progressively disclosed in Find results, using existing cards, semantic text and 56px buttons. Keep optional preferences and focused results separate; preserve Figma spacing, readable labels and hidden indicators. No new artwork or redesign.

MAP-01: approved D10 metadata/render inspected (7:1579), using the same Figma session as AI-04/01. Live provider map replaces only the illustrative map content; optional public points open in a focused picker. Public landmark workflow remains usable without a map. Native screenshot .cache/android/public-map-native-final.png was inspected for real tiles, pin, 67x20 uncropped official logo, 48px attribution and primary confirmation. Keep non-map alternatives, readable fields, 16px gaps, 24px margins and hidden indicators. No static artwork was redrawn or Figma baseline changed.

MAP-02 follows P04/P06 in Figma session 6ae1d277-e04a-4b9f-a8e0-233fb8476815, preserving the focused map/list alternative, readable existing controls and public-waypoint labels. No new artwork. Multi-pin bounds use SDK v11 flat [west,south,east,north]; dashed lines avoid implying road routing or live tracking. Native signed-in preview remains unverified; browser states and Android export pass.
