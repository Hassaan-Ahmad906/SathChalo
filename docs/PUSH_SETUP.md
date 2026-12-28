# Private Android push delivery

## 28 December mobile alert refinement

New Android builds use separate high-importance `activity-v2` and maximum-
importance `calls-v2` channels with system sound and a private lock-screen visibility request.
Android reserves channel lock-screen visibility changes for the system/ranker;
the test AVD reports inherited visibility (`-1000`). Server FCM notifications
also request `PRIVATE` and contain only generic content. User/system lock-screen
policy still controls display; app channel configuration cannot override it.
See [Android channel visibility](https://developer.android.com/reference/android/app/NotificationChannel#setLockscreenVisibility(int)).
Versioned channel IDs are required because Android retains user channel settings.
User-visible FCM activity uses high transport priority; ringing alerts retain their
short15-second maximum TTL and distinct collapse tag. Generic call wording contains
no caller identity, message body, route or booking ID. Tapping still reauthorizes
in-app content; expired invitations cannot join a room. Foreground banners remain
independently authorized, avoiding duplicate OS banners while the app is open.

FCM notification payloads support Android system-tray delivery while backgrounded.
This is an OS alert, not a background media service or unrestricted full-screen
call overlay. Notification permission, channel settings, Google Play services,
network, OEM battery policy and force-stop behavior affect delivery; no guarantee
of instant receipt is made. See [Firebase receiving behavior](https://firebase.google.com/docs/cloud-messaging/android/receive-messages)
and [FCM Android configuration](https://firebase.google.com/docs/reference/fcm/rest/v1/projects.messages).

Optional Commute tips are OFF by default, separate from transactional push and
controlled in Notifications. Opt-in schedules one device-local weekly reminder
around Monday18:00 device time (Android can defer inexact alarms); there is no marketing server, bulk send, targeting
or paid API. Disable/logout/account switch cancels only the app-owned reminder.
The fixed tips tap opens Home; arbitrary payload URLs are ignored. User preferences
are private, and reminders contain no personal history or institutional claims.

Five native-adapter unit checks and13 sender/worker checks pass; they cover
channels, default opt-out, one weekly schedule, account switching, logout races,
permission denial, fixed tap hints, urgent TTL and private payloads. Actual new
background delivery remains a separately labelled emulator/device check.

The in-app inbox is authoritative. Push is a generic prompt to reopen the app;
it never contains names, message bodies, routes, documents, booking identifiers,
room grants or staff data. Receiving or tapping an alert grants no access.

## Development operator sequence

Use the confirmed development project only. Keep Firebase on Spark without
billing. Android configuration belongs in ignored `google-services.json`; the
dedicated sending service account belongs only in Supabase secrets as
`FCM_SERVICE_ACCOUNT_JSON`. See [FIREBASE_SETUP.md](FIREBASE_SETUP.md). Never put
the server JSON in public environment variables or the Android bundle.

1. Validate migration `20261213000100_private_push_dispatch.sql` locally, then
   apply it additively to development. Do not use `db push` until the existing
   migration history is reconciled.
2. Upload the dedicated credential using an ignored env file and authenticated
   CLI secrets configuration. Deploy `push-worker` with its checked-in config.
   JWT gateway verification is replaced by the worker's strict one-use proof;
   browser origins and unauthenticated RPCs are denied.
3. In one authenticated SQL session, set `sathchalo.push_worker_url` to the
   current project's HTTPS `/functions/v1/push-worker` endpoint, then execute
   `supabase/setup/push-worker-cron.sql`. Push must remain disabled during setup.
4. Observe `supabase/checks/push-dispatch.sql`. The scheduled disabled warmup
   authenticates Google OAuth without selecting devices or sending a message.
   Check worker and scheduler health before executing
   `supabase/setup/enable-development-push.sql` for synthetic acceptance.
5. Run `npm run check:push`. A native notification build and actual device
   delivery are separate acceptance checks. Configuration/OAuth success alone
   does not prove sending permission or receipt.
6. `supabase/setup/disable-development-push.sql` stops new work without removing
   inbox notifications. One already admitted generic network send can still
   arrive. Do not claim remote recall of OS notifications.

## Authorization, retries and limits

The five-second private scheduler sends **no idle HTTP requests**. Its encrypted
Vault seed never enters the managed network queue; each dispatch uses a random,
one-use proof valid for thirty seconds. Pending proofs are not rotated during a
cold start. A twenty-five-second global worker lease serializes claims and
callbacks. No application role can read tokens or delivery receipts directly.

The bounded pilot permits two jobs and two devices per job, at most five
delivery attempts with backoff, 1,600 dispatches per UTC month and 12,000 retained
per-device receipts for the pilot. Monthly rollover resets dispatch allowance,
not the lifetime receipt cap. Hitting a cap preserves the in-app fallback.
Receipt storage needs an explicit reviewed retention task before extending the
pilot. No billing or automatic paid fallback is enabled.

Each send rechecks current campus approval, ownership, opt-out, token expiry,
notification revision and eligibility. Already successful devices are not
retried by the outbox. Ambiguous provider failures may still produce duplicate
generic alerts: delivery is at least once, not exactly once. Explicit FCM
`UNREGISTERED` responses only disable the matching current owner/token hash.
Call alerts expire with ringing and never start background camera/microphone.

## Native controls and acceptance

The Android build includes Expo notifications 58.1.11. Notifications → Phone
alerts is the explicit opt-in; initial sign-in never prompts. An approved
account and enabled server gate are required. Android channel creation precedes
permission/token requests. Browser and older-native module failures retain the
in-app fallback. No Expo push relay is used.

SecureStore holds the random installation proof, owning account choice and
pending-cleanup marker, never the FCM token. Foreground refresh renews opted-in
registrations without requesting permission. Token rotation uses the supplied
event token. Logout/opt-out revokes the registration and deletes the Firebase
token, with failed cleanup retried without re-enabling. In-flight generic OS
alerts can still arrive; tapping always opens the current authorized inbox.

Native permission, actual provider send and OS receipt need separate evidence.
The local build/install and controller tests alone do not establish delivery.

13 December live acceptance: one genuine synthetic Student2 booking request
produced one successful private delivery receipt, zero pending/failed receipts,
and an Android OS notification with the driver app backgrounded. Its body was
the fixed generic text; tapping opened the authenticated Notifications/Phone
alerts screen, with no sign-in prompt or media controls. No token, private
content or provider response was printed. Physical delivery, opt-out and OS
denial remain separate acceptance checks. Push is enabled only during QA.

## Provider references

Checked 13 December 2026: [Expo notifications SDK 58](https://docs.expo.dev/versions/latest/sdk/notifications/)
recommends `~58.1.11`, native device tokens support direct FCM, and Android remote
push requires a native build. [Firebase pricing](https://firebase.google.com/pricing)
lists Spark without a payment method and Cloud Messaging without a service
charge. [FCM HTTP v1](https://firebase.google.com/docs/cloud-messaging/send/v1-api)
uses a server OAuth identity; [message fields](https://firebase.google.com/docs/reference/fcm/rest/v1/projects.messages)
define TTL, collapse and package restrictions. No Expo paid service is needed.
