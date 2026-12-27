# Academic assessment walkthrough

Use **beta.13 / code 14**, described in [APK_BETA13_HANDOFF.md](APK_BETA13_HANDOFF.md).
Use synthetic accounts and documents only. On 28 December the owner requested
finalization and explicitly deferred phone testing. A PC/web or emulator demo
can show the implemented journey; it does not establish physical GPS, HD or latency.

## Prepare

1. Use the verified standalone APK or start PC review with `npm run web:review` and
   open `http://localhost:8083`. Review mode needs a restart after source changes;
   browser reload clears its memory-only session. Installed APKs need internet,
   but do not require Metro, Expo Go or USB debugging.
2. Prepare separate student, approved driver, reviewer, coordinator and administrator
   accounts only where the university authorizes those roles. Enter passwords and
   authenticator codes privately. Never display QR seeds, server secrets or real evidence.
3. Use a future synthetic ride, one passenger seat and PKR 0. Preserve completed /
   cancelled / expired history; never reset states merely to bypass authorization.
4. Retain the free-pilot controls and disabled evidence deletion. See OPERATIONS.md
   for current schema/history and measured aggregate usage. Do not change live settings.

## Demonstrate

| Actor / area | Expected behavior |
| --- | --- |
| Account | Choose university/campus; Google or eligible `.edu.pk` email signup; inbox code and recovery flows. Basic sign-in opens Home without granting protected privileges. |
| Student | Apply from Requests, submit required synthetic evidence and follow pending/rejected/current status. Actual enrollment requires authorized staff review. |
| Reviewer | Confirm MFA privately, review case-bound evidence and deliberately approve/reject. Expired private views require reauthorization; no self-review. |
| Coordinator / administrator | Show university-scoped coverage, members, ratings and team controls. Reviewer first, coordinator fallback when no eligible reviewer covers the applicant, administrator fallback when neither campus role covers them. |
| Driver | Obtain separate current licence/vehicle approvals; offer a future ride with public meeting points, seats and editable contribution. |
| Maps | Search and map selection update each other. Fastest is recommended; drivers can inspect pale alternatives. A passenger cannot choose the started-trip route. |
| Assistance | Explain eligible-ride matching as preference fit, never a safety score. Fuel suggestions reuse mapped route distance only when appropriate; fuel price and contribution stay editable. |
| Booking | Request a seat at a public pickup; acceptance changes capacity atomically. Cancellation restores a confirmed seat once. |
| Communication | Open the authorized booking conversation. Show message/history/reconnect, generic activity banners and block/report controls. Closed trips retain eligible read-only history. |
| Started trip | Both views use the same canonical driver-controlled route. Location sharing is explicit, foreground-only and limited to confirmed participants. Moving-phone accuracy remains deferred. |
| Completion / feedback | Start/complete with explicit confirmations. Eligible trip participants can submit one rating and optional feedback. Reports/appeals remain scoped. |
| Appearance | Show medium components, light/dark/device appearance, approved logo variants, hidden scroll indicators and minimum 48px targets. |

Staff can publish official work contacts. Students use Requests > Contact university
team or Account support. No login address is automatically published and no office
or reviewer is invented when contacts are absent. See STAFF_OPERATIONS.md for the
full role matrix and institutional account setup.

## Communication evidence and deferred work

Automated PC tests use controlled providers and synthetic media. Prior phone/browser
voice/video, cleanup, permissions and revocation evidence is preserved in TEST_REPORT.md.
No fresh physical media or GPS trial is performed in this closeout. Do not describe
published tracks, a Connected label or a synthetic source as proof of received HD.
Fresh phone controls, audio routing, weak-network, moving-GPS and repeated p95 / HD
measurements remain deferred. Private inbox and fresh live MFA acceptance still need
owner participation; never capture or request their codes in chat.

End any genuine controlled call and verify its cleanup when conducting later media QA.
Keep retention deletion off and do not enable billing or public production deployment.
This handoff is an academic prerelease using a generated test certificate.
