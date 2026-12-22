# Assessment walkthrough

Use synthetic accounts and evidence only. The current APK is an internal
prerelease; use beta.6 and see APK_BETA6_HANDOFF.md for the exact checksum.
Earlier Redmi Note13 installation and driver Home are owner-confirmed; this
is not beta.6 phone acceptance. Actual earlier phone-to-browser video/audio
reception is recorded; remaining media acceptance is detailed below.

## Prepare

1. Install the verified APK. Internet is required; Metro and USB debugging are
   unnecessary. Keep the phone unlocked during foreground communication.
2. Use separate prepared student, approved driver and campus reviewer accounts.
   Enter passwords and reviewer authenticator codes privately. Never show the
   reviewer QR/setup key, server configuration or actual identity evidence.
3. For PC review, run `npm run web:review` and open `http://localhost:8083`.
   It does not watch source changes. Reloading clears its in-memory sign-in.
4. Use an open future synthetic ride, one seat and PKR 0. A past, completed or
   cancelled fixture cannot be reset merely to bypass authorization.
5. Call/push usage requires the existing guarded development operator setup in
   CALLING_SETUP.md and PUSH_SETUP.md. Keep retention deletion disabled. Check
   OPERATIONS.md for free-pilot counts and current migration history.

## Demonstrate the core journey

| Screen / actor | Action and expected result |
| --- | --- |
| Signed-in Home | Home opens after basic authentication. Requests contains applications; Account contains appearance and support. Authentication alone grants no ride or review authority. |
| New/pending student | Open Requests; submit synthetic student evidence and inspect pending status. Protected ride actions require current staff approval. |
| Campus reviewer | Open Staff workspace; confirm TOTP privately. Review enrollment, evidence and address checks before a deliberate decision. Inline resume reauthorizes expired private views while retaining non-sensitive review progress. |
| Driver | Submit the separate licence/vehicle application; after approval, Offer a ride uses an approved vehicle, public landmarks, future departure, seats and agreed PKR contribution. |
| Student | Find a ride; use time, origin, seats and optional price/rating/public-pin distance filters. Explain preference matching and the editable fuel estimate without calling either a safety score or road-routing result. |
| Booking | Request a public pickup. The driver accepts once; confirmed capacity changes atomically. Cancellation restores a confirmed seat once. |
| Communication | Open the booking conversation; exchange a synthetic message and show unread/reconnect behavior. Closed trips retain read-only history and reporting. |
| Phone alerts | Explicitly enable Android alerts. A genuine booking/message event produces generic notification content; tapping opens the authenticated inbox. Actual emulator receipt/tap passed; physical delivery remains to be checked. |
| Foreground call | Both participants are eligible and safely parked. Invite, accept and grant permissions privately. Actual phone-to-PC decoded video/audio, browser mute/unmute and end/provider cleanup pass; verify the remaining physical controls and network cases separately. |
| Trip completion | Start and complete through explicit confirmations. Eligible participants can leave one 1–5 rating and an optional comment. Reports remain available for closed or blocked bookings. |
| Staff workflows | Show campus-scoped reports/appeals and counts. Coordinator groups below five students are suppressed. Existing system administrators alone assign separate campus staff with a reason and expiry. |

## Record actual device acceptance

For each trial, record the APK checksum, devices/Android versions, network,
outcome and observed error. Measure repeated chat/call setup trials before
reporting p95; record negotiated received resolution/frame counts before an HD
claim. A Connected label or published video track does not prove reception.

Phone-side video and a known PC audio test tone are owner-confirmed in real
connected calls; PC received phone video/audio automatically. Remaining checks
include physical camera/mic denial and return from permission
UI, audio routing modes, camera/mute controls, weak-network
fallback, background teardown, live block/revocation and the five-minute cap.
Use synthetic media or point the phone at a blank test page; do not record
personal surroundings. Keep unexpected notification contents private.

Before ending controlled QA, end any call and verify provider cleanup; disable
new calls/push using the documented guarded operator scripts. Preserve fixture
history and account data. No store publication, billing change or production
release is authorized by this walkthrough.
