# SathChalo Phase 1 design handoff

Last updated: 30 November 2026 (Asia/Karachi).
Status: APPROVED BASELINE. The user approved V1.0 on 30 November 2026 with `sure design is approved startdvelopemnt`. Phase 2 is authorized; current progress is in PROJECT_STATUS.md.

User-authorized amendment on 4 December: login opens Home and applications move inside the portal. [Section 09](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=81-4159) adds eight editable 393 x 852 frames: Home new `81:4211`, pending `81:4264`, approved `81:4317`; Requests new `81:4363`, pending `81:4406`, approved `81:4449`; Account `81:4492`; approved Home dark `81:4546`. Reusable Welcome, Commute preview and three navigation components reuse the existing semantic Light/Dark variables, fonts, buttons and icons. Body, action and navigation text is at least 15 px. Rendered light/dark Home, Requests and Account were inspected through MCP. Sign-in prototype actions now enter Home; tabs, application status and Account links are connected. These are development-availability views, not a claim that ride booking or driver onboarding works. New task MCP session: `bc602ea0-8d5f-42e1-bbe2-84cae343a7a0`. No named Figma history version is claimed.

On 5 December DRIVER-01 connects the approved D01-D07 screens. Requests driver rows `81:4384`, `81:4427`, `81:4470` now say "Apply or check your application" and prototype into D01 `7:1056`; ride booking remains unavailable. Driver task MCP session: `de2b6fba-6a7f-4d47-aad8-55e8f68cfd86`. Existing licence/vehicle/review/status frames were inspected before implementation. This enables an already approved flow; it does not change verification requirements.

## Approval gate

The user has released the UI gate with an unambiguous equivalent of **UI APPROVED — START DEVELOPMENT**. Keep material UI, security, cost and scope changes behind the remaining approval gates. The sections below preserve Phase 1 evidence and describe the design as delivered, not application implementation.

## Sources read completely

- MASTER_PROMPT.md
- PROJECT_SPEC.md (V4.0)
- AGENTS.md
- SathChalo_Final_Project_Documentation_v4_Free_Tier.docx (all 437 body paragraphs, including tables)

No material product-scope conflict was found. The master's explicit design approval gate takes precedence over the roadmap's service setup tasks. All setup stays after approval.
The fourteen-day plan assumes design approval by Day 2; later approval reduces the time available for implementation and device validation.

## Figma destination and continuation

- [Open Figma review guide](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=22-106)
- [Open onboarding prototype](https://www.figma.com/proto/M3vqmrr49Pg6OROno9DWFv?page-id=2%3A53&node-id=4-107&starting-point-node-id=4-107&scaling=scale-down&content-scaling=fixed)
- [Open passenger prototype](https://www.figma.com/proto/M3vqmrr49Pg6OROno9DWFv?page-id=2%3A53&node-id=5-444&starting-point-node-id=5-444&scaling=scale-down&content-scaling=fixed)
- File: SathChalo · Mobile Design & Prototype
- File key: M3vqmrr49Pg6OROno9DWFv
- Team: Hassaan Ahmad's team; connected account has a Full student seat.
- MCP session: 92996a83-5f6f-4a98-b98b-c48263688ff2. Reuse this session for feedback and finishing the same design task when supported; do not create another file.
- V1.0 is our design revision label, not a claim of a named Figma version-history checkpoint.

Pages:
1. 01 · Foundations & Components (0:1)
2. 02 · App Screens & Prototypes (2:53)
3. 03 · Review & Coverage (2:54)

Every app role is on the same prototype page because Figma navigation requires same-page destination frames. Eight named sections separate user journeys, staff and failure states.
Review guide: 22:106. Requirement coverage: 22:235. QA board: 22:262.

## Completed design coverage

145 native, editable Android reference frames (393 × 852), with scrollable content, fixed action areas and student navigation.
The file contains Manrope headings, Inter body text, color/spacing/radius variables, semantic color aliases, six text styles and 15 reusable UI component families:
Button, Field, Status badge, List row, Info banner, Document upload, Ride card, Trip summary, Metric, Navigation item, Student navigation, Call control, Chat bubble, Skeleton card and Rating form.
Vector icons and inverse call icons remain editable components. No screen is a flattened image.

- Account and student verification: Google/provisioned login, temporary password/recovery, role intent, legal name/email/roll/campus/phone, CNIC, full address, address evidence/alternative, CNIC/card uploads, private preview/error, consent, pending/rejected/resubmit/verified/suspended/deactivated and renewal.
- Passenger: campus home, full December date selector, route/time/seats/budget, map/list, filters, explanations, public pickup selection, contribution terms, request/confirmed/rejected/full/expired and no-results.
- Driver: separate licence front/back/number/expiry/class and vehicle evidence, pending/resubmit/renewal, publication wizard, approved vehicle selection, waypoints, estimated distance, date/time/seats, editable contribution estimate, preview, requests, accept/reject, cancel/start/complete.
- Trips and account: upcoming/history, fixed booking terms, notifications, completed-trip 1–5 rating selection, report/block/unblock, account/logout/private verification and support.
- Communication: inbox/unread/timestamps, send/error/reconnect/read-only history; incoming/outgoing voice/video, acceptance/decline, mute/speaker/camera/end, adaptive video/audio fallback, permission denial, missed/history/revocation, five-minute limit and driving restriction.
- Staff: MFA, campus counts, student/driver review, private evidence, reasons and confirmation, moderation/suspension/appeal, coarse area/time demand with suppressed low counts, separate system workspace, staff assignment and audit.
- Representative loading/offline/empty/errors, denied location/push/camera/mic/access, unavailable maps/calling quota, identity conflict, invalid publication, expired private preview/session and no-show resolution.

Synthetic fixture identities are separate: passenger Ayaan Siddiq, driver counterpart Saad K.; driver application and staff records are fictional.
PKR 180 passenger booking and PKR 120 driver-publication estimate are separate sample journeys.
No real CNIC, licence, home address, phone, university secret or credential was placed in Figma.
Campus emergency contacts are deliberately not fabricated.

## Prototype coverage and boundaries

- 732 stored prototype reactions across mobile screens, including navigation, rating choices, overlays and timeouts.
- Bottom navigation is connected; selected current tabs are static.
- Document previews open as overlays so Use image/Back can return to the originating upload form.
- Initial rating submission is disabled; choosing 1–5 opens the corresponding component-backed selection state and enables submission.
- Incoming voice/video flows require Accept before reaching the active state.
- Outgoing calls time out after 20 seconds; active call frames have a 300-second timeout.
- Timer displays are illustrative and may reset when navigating between call-state frames. Real call caps must be enforced server-side after approval.
- Forms, uploads, authentication, maps, notifications, messaging and media show predetermined synthetic states. Calendar choices demonstrate the fixed 1 December sample journey. Refresh does not fetch live data.
- MCP rejected direct CHANGE_TO interactions; equivalent rating and control states use confirmed frame-navigation reactions. This is resolved, not a development blocker.
- Prototype reactions were authored and read back through MCP. No claim of a human usability test, real authentication, actual media session or device test is made.

## Design QA evidence

Final structural audit:
- 145 mobile frames; all 393 × 852.
- 6,773 descendants, including 1,787 component instances.
- 4,563 descendant nodes have variable bindings.
- Fonts found: Inter, Manrope.
- No incorrect frame dimensions, horizontal text overflow, sub-48 px interactive targets or image-filled screen nodes were found.
- Calendar hit areas were corrected to 48 × 48; main buttons are 52 px tall.
- Explicit inverse icon masters fixed microphone contrast on dark call surfaces.
- Contrast: primary white/teal 4.92:1; body/canvas 13.30:1; muted/canvas 5.47:1; inverse call icons/dark surface 10.92:1.
- Rendered welcome, student profile, passenger home, full calendar, contribution estimate, rating, video call, staff review and review guide were visually inspected; meaningful defects were corrected.

This is design verification, not application acceptance. RLS, private storage, revocation, atomic booking, free-tier eligibility and SDK compatibility remain unimplemented and untested.
No latency, negotiated HD resolution, security enforcement or call-quality measurement is claimed.

## Requirement and acceptance mapping

| Scenarios | Design references |
| --- | --- |
| FR-01 / T01, T15–20 | A01–A16, U03–U08, S10–S14 |
| FR-02 | D01–D07, D19, U03B/U08/U08B/U08C |
| FR-03 / T02–03 | D09–D13, S13 |
| FR-04 / AI-01 / T10, T14 | P01–P15, S04/S07 |
| FR-05 / T04–07 | P08–P12, D14–D18, Q03/Q04 |
| FR-06 / T13 | Q01/Q01B/Q02, D16/D18, Q07 |
| FR-07 / T21–27 | M01–M17, Q09, S09/S15 |
| FR-08 / T11 | Q05, S08 |
| FR-09 / T09 | Q07/Q07B, Q07-1 through Q07-5, Q08–Q10 |
| FR-12 / AI-04 | P06/P08, D12/D13 |
| T08, T12, T19 | U05, S10/S14, M04/M15 |
| Staff and moderation | U01–U17, K01/K02, Z01–Z05, S17 |

Preferences/personalization remain stretch. Recurring rides, demand ML, rich background calling, live tracking, payments, iOS and a separate staff web dashboard remain future scope.

## Workspace and Git

The workspace originally contained only SathChalo_Codex_Handoff. No existing .git directory was found at the workspace root.
Only this design handoff note was added locally. No application code or backend files were created. No dependency installation, credential request, Git initialization, commit or push occurred.
After explicit UI approval, follow MASTER_PROMPT.md: record approval and the approved Figma revision, obtain repository/branch access when needed, and commit and push every validated logical development task.

## Next action

Resume Phase 2 from PROJECT_STATUS.md using the approved stack and just-in-time secure setup workflow. Apply future requested UI changes to the same Figma file and validate affected frames. Approval was explicit; do not infer additional scope such as profile-photo uploads.

APP-02a implements the basic profile portion of A05 (4:277): shared 24px page margins, 16px section gaps, 20px heading and readable inputs. University selection is added for the approved Pakistan-wide scope. The currently supported provisioned account supplies the read-only university email. Mobile number belongs to the forthcoming private step; it is not stored in the basic profile table. The current slice uses Save profile instead of implying that the unfinished document flow can continue. Existing Figma frames were read and retained without edits.

## Frame index

| Key | Editable frame | Node ID |
| --- | --- | --- |
| A01 | [A01 · SathChalo](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=4-107) | 4:107 |
| A02 | [A02 · Welcome back](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=4-143) | 4:143 |
| A03 | [A03 · Account support](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=4-188) | 4:188 |
| A04 | [A04 · How will you travel?](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=4-234) | 4:234 |
| A05 | [A05 · Your student profile](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=4-277) | 4:277 |
| A06 | [A06 · Private identity](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=4-317) | 4:317 |
| A07 | [A07 · Verify your documents](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=4-363) | 4:363 |
| A08 | [A08 · Confirm your address](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=4-411) | 4:411 |
| A08B | [A08B · Address confirmation](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=4-453) | 4:453 |
| A09 | [A09 · Private document preview](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=4-482) | 4:482 |
| A10 | [A10 · Upload needs attention](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=4-510) | 4:510 |
| A11 | [A11 · Review & consent](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=4-543) | 4:543 |
| A12 | [A12 · Review in progress](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=4-586) | 4:586 |
| A13 | [A13 · Update your submission](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=4-640) | 4:640 |
| A14 | [A14 · You’re verified](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=4-672) | 4:672 |
| A15 | [A15 · Access restricted](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=4-717) | 4:717 |
| A16 | [A16 · Renew verification](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=4-754) | 4:754 |
| P01 | [P01 · Morning, Ayaan](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=5-444) | 5:444 |
| P02 | [P02 · Find a ride](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=5-527) | 5:527 |
| P02B | [P02B · When are you going?](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=5-607) | 5:607 |
| P03 | [P03 · Rides for your morning](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=5-680) | 5:680 |
| P04 | [P04 · Explore the route](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=5-760) | 5:760 |
| P05 | [P05 · Refine your rides](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=5-837) | 5:837 |
| P06 | [P06 · Your ride to campus](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=5-886) | 5:886 |
| P07 | [P07 · Choose your pickup](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=5-970) | 5:970 |
| P08 | [P08 · Review your request](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=5-1022) | 5:1022 |
| P09 | [P09 · Request sent](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=5-1062) | 5:1062 |
| P10 | [P10 · Your seat is confirmed](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=5-1134) | 5:1134 |
| P10B | [P10B · Your agreed meeting point](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=5-1209) | 5:1209 |
| P11 | [P11 · Request not accepted](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=5-1253) | 5:1253 |
| P12 | [P12 · This ride is full](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=5-1316) | 5:1316 |
| P13 | [P13 · No rides found](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=5-1370) | 5:1370 |
| P15 | [P15 · Why this ride?](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=5-1440) | 5:1440 |
| D01 | [D01 · Share your commute](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=7-1056) | 7:1056 |
| D02 | [D02 · Your driving licence](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=7-1134) | 7:1134 |
| D03 | [D03 · Licence preview](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=7-1183) | 7:1183 |
| D04 | [D04 · Add your vehicle](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=7-1213) | 7:1213 |
| D05 | [D05 · Review driver application](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=7-1261) | 7:1261 |
| D06 | [D06 · Driver review pending](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=7-1302) | 7:1302 |
| D07 | [D07 · Update driver evidence](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=7-1371) | 7:1371 |
| D08 | [D08 · Your driver hub](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=7-1402) | 7:1402 |
| D09 | [D09 · Where are you heading?](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=7-1476) | 7:1476 |
| D09B | [D09B · Choose a vehicle](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=7-1546) | 7:1546 |
| D10 | [D10 · Route & public pickups](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=7-1579) | 7:1579 |
| D11 | [D11 · When & how many?](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=7-1644) | 7:1644 |
| D12 | [D12 · Share the fuel cost](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=7-1682) | 7:1682 |
| D13 | [D13 · Ready to share?](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=7-1727) | 7:1727 |
| D14 | [D14 · Ride requests](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=7-1779) | 7:1779 |
| D15 | [D15 · Review seat request](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=7-1849) | 7:1849 |
| D15B | [D15B · Passenger confirmed](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=7-1898) | 7:1898 |
| D15C | [D15C · Reject this request?](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=7-1961) | 7:1961 |
| D16 | [D16 · Your campus trip](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=7-1986) | 7:1986 |
| D17 | [D17 · Cancel this ride?](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=7-2072) | 7:2072 |
| D18 | [D18 · Trip in progress](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=7-2108) | 7:2108 |
| D19 | [D19 · Driver renewal required](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=7-2176) | 7:2176 |
| Q01 | [Q01 · My Trips](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=8-1750) | 8:1750 |
| Q01B | [Q01B · Trip history](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=8-1810) | 8:1810 |
| Q02 | [Q02 · Trip details](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=8-1866) | 8:1866 |
| Q03 | [Q03 · Cancel your booking?](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=8-1957) | 8:1957 |
| Q04 | [Q04 · Trip cancelled](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=8-1994) | 8:1994 |
| Q05 | [Q05 · Notifications](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=8-2059) | 8:2059 |
| Q06 | [Q06 · Your profile](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=8-2141) | 8:2141 |
| Q07 | [Q07 · Journey complete](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=8-2236) | 8:2236 |
| Q07B | [Q07B · Thanks for the feedback](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=8-2285) | 8:2285 |
| Q08 | [Q08 · Report a concern](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=8-2343) | 8:2343 |
| Q08B | [Q08B · Report submitted](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=8-2390) | 8:2390 |
| Q09 | [Q09 · Block this user?](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=8-2424) | 8:2424 |
| Q10 | [Q10 · Safety & support](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=8-2459) | 8:2459 |
| Q10B | [Q10B · Blocked users](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=8-2542) | 8:2542 |
| Q10C | [Q10C · Unblock this user?](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=8-2573) | 8:2573 |
| Q11 | [Q11 · Sign out?](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=8-2592) | 8:2592 |
| Q12 | [Q12 · Private verification](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=8-2611) | 8:2611 |
| Q13 | [Q13 · Request expired](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=8-2687) | 8:2687 |
| M01 | [M01 · Inbox](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=9-2391) | 9:2391 |
| M02 | [M02 · Saad K.](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=9-2470) | 9:2470 |
| M03 | [M03 · Saad K.](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=9-2548) | 9:2548 |
| M03B | [M03B · Message not sent](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=9-2611) | 9:2611 |
| M04 | [M04 · Completed trip chat](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=9-2666) | 9:2666 |
| M05 | [M05 · Outgoing voice call](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=9-2732) | 9:2732 |
| M05B | [M05B · Incoming voice call](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=9-2756) | 9:2756 |
| M06 | [M06 · Voice call](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=9-2787) | 9:2787 |
| M06B | [M06B · Voice call · muted](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=9-2824) | 9:2824 |
| M06C | [M06C · Voice call · speaker](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=9-2860) | 9:2860 |
| M07 | [M07 · Outgoing video call](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=9-2896) | 9:2896 |
| M08 | [M08 · Incoming video call](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=9-2926) | 9:2926 |
| M09 | [M09 · Video call](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=9-2957) | 9:2957 |
| M09B | [M09B · Video call · muted](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=9-3005) | 9:3005 |
| M10 | [M10 · Video call · camera off](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=9-3043) | 9:3043 |
| M11 | [M11 · Connection is weak](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=9-3079) | 9:3079 |
| M12 | [M12 · Permission needed](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=9-3107) | 9:3107 |
| M13 | [M13 · Call history](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=9-3142) | 9:3142 |
| M14 | [M14 · Call declined](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=9-3215) | 9:3215 |
| M15 | [M15 · Communication closed](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=9-3241) | 9:3241 |
| M16 | [M16 · Call ended](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=9-3276) | 9:3276 |
| M17 | [M17 · Reconnecting chat](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=9-3310) | 9:3310 |
| U01 | [U01 · Staff sign-in](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=10-107) | 10:107 |
| U01B | [U01B · Confirm staff access](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=10-143) | 10:143 |
| U02 | [U02 · Campus overview](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=10-180) | 10:180 |
| U03 | [U03 · Verification queue](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=10-240) | 10:240 |
| U03B | [U03B · Driver review queue](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=10-294) | 10:294 |
| U04 | [U04 · Review student application](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=10-339) | 10:339 |
| U05 | [U05 · Secure document review](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=10-406) | 10:406 |
| U06 | [U06 · Student review decision](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=10-456) | 10:456 |
| U06B | [U06B · Confirm student approval](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=10-496) | 10:496 |
| U06C | [U06C · Request changes or reject](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=10-526) | 10:526 |
| U07 | [U07 · Decision recorded](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=10-561) | 10:561 |
| U08 | [U08 · Review driver eligibility](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=10-597) | 10:597 |
| U08B | [U08B · Review unavailable](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=10-670) | 10:670 |
| U08C | [U08C · Confirm driver approval](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=10-696) | 10:696 |
| U09 | [U09 · Reports & appeals](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=10-747) | 10:747 |
| U10 | [U10 · Review report](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=10-796) | 10:796 |
| U11 | [U11 · Moderation decision](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=10-845) | 10:845 |
| U11B | [U11B · Confirm suspension](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=10-880) | 10:880 |
| K01 | [K01 · Campus commute demand](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=10-906) | 10:906 |
| K02 | [K02 · Area & time summary](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=10-956) | 10:956 |
| Z01 | [Z01 · System workspace](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=10-993) | 10:993 |
| Z02 | [Z02 · Staff assignments](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=10-1045) | 10:1045 |
| Z03 | [Z03 · Assign staff role](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=10-1088) | 10:1088 |
| Z04 | [Z04 · Confirm staff access](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=10-1130) | 10:1130 |
| U16 | [U16 · Audit log](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=10-1173) | 10:1173 |
| U17 | [U17 · Audit event](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=10-1225) | 10:1225 |
| Z05 | [Z05 · Campus pilot configuration](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=10-1266) | 10:1266 |
| S01 | [S01 · Finding your rides](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=11-783) | 11:783 |
| S02 | [S02 · You’re offline](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=11-832) | 11:832 |
| S03 | [S03 · Something went wrong](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=11-887) | 11:887 |
| S04 | [S04 · Location access is off](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=11-921) | 11:921 |
| S05 | [S05 · No conversations yet](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=11-958) | 11:958 |
| S06 | [S06 · Your journey starts here](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=11-1006) | 11:1006 |
| S07 | [S07 · Map unavailable](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=11-1060) | 11:1060 |
| S08 | [S08 · Push alerts are off](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=11-1130) | 11:1130 |
| S09 | [S09 · Calling is unavailable](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=11-1163) | 11:1163 |
| S10 | [S10 · Access not permitted](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=11-1189) | 11:1189 |
| S11 | [S11 · Session expired](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=11-1215) | 11:1215 |
| S12 | [S12 · Identity needs review](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=11-1238) | 11:1238 |
| S13 | [S13 · Check your ride details](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=11-1272) | 11:1272 |
| S14 | [S14 · Private preview expired](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=11-1304) | 11:1304 |
| S15 | [S15 · Call missed](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=11-1329) | 11:1329 |
| S16 | [S16 · Account deactivated](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=11-1362) | 11:1362 |
| S17 | [S17 · No-show resolution](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=11-1389) | 11:1389 |
| Q07-1 | [Q07-1 · Rating selected · 1 of 5](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=17-4303) | 17:4303 |
| Q07-2 | [Q07-2 · Rating selected · 2 of 5](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=17-4321) | 17:4321 |
| Q07-3 | [Q07-3 · Rating selected · 3 of 5](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=17-4339) | 17:4339 |
| Q07-4 | [Q07-4 · Rating selected · 4 of 5](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=17-4357) | 17:4357 |
| Q07-5 | [Q07-5 · Rating selected · 5 of 5](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=17-4375) | 17:4375 |
| M09C | [M09C · Video call · speaker on](https://www.figma.com/design/M3vqmrr49Pg6OROno9DWFv?node-id=17-4393) | 17:4393 |

APP-02b reads and implements A06 4:317, A07 4:363, A08 4:411, A11 4:543 and A12 4:586 from the approved file. The private mobile number moved from the basic profile slice into private identity collection, preserving the public/private data boundary. Review cards use the Figma row proportions with centered icons and readable shared typography. Preview images use contain without cropping or rotation. Necessary form scrolling remains enabled with indicators hidden. Consent/pending and narrow private-preview renders were inspected; no Figma frames were changed.
