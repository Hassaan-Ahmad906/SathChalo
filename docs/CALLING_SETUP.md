# Foreground calling setup and acceptance

Updated 14 December 2026. Signaling, trusted admission/cleanup and foreground
screens are implemented. Actual Redmi/browser voice connection and decoded
video reception now pass. Phone-side video is owner-confirmed; after an initial
inaudible/missed sample, the owner confirms the known PC test tone on Redmi in
a subsequent connected voice call. Remaining
permission/routing/network/revocation/cap acceptance is open. Calling is
for controlled development QA only, not generally released. Dated notes below
preserve earlier evidence; CURRENT_REPORT.md is the current snapshot.

8 December update: incoming/outgoing/active client screens and guarded media lifecycle are implemented; backend 221/221, unit 67/67 and final browser 27/27 pass. Actual paired voice connection did not pass and video was not reached. Initiation was disabled again at session closeout; do not enable it for general use. Diagnose the live failure first. The guarded enable-development-calls.sql requires fresh real worker/scheduler health and records an operator audit; disable-development-calls.sql retires signaling while leaving cleanup scheduled. These are development operator tools, not app-role permissions or release approval.

Use the owner's existing LiveKit Build/free project with no billing. The public WebSocket URL belongs in the ignored app environment. LIVEKIT_API_KEY and LIVEKIT_API_SECRET belong only in backend secrets; never in EXPO_PUBLIC variables, chat, Git or screenshots. No agents, recording, telephony, screen sharing or paid service is configured.

## Backend

The development database has migrations through 20261207000300 applied. Reconcile the existing CLI migration history before any db push. Do not reapply the already-applied migrations. The application uses public authenticated signaling RPCs and two self-authenticating Edge Functions:

- call-session validates the bearer online, derives the actor, forwards lifecycle actions through that user's database context, and admits only accepted/current eligible participants.
- call-worker requires an opaque expiring scheduler proof before it can claim bounded work. A client JWT alone grants no worker authority.

Both functions pin Supabase JS 2.120.0 and livekit-server-sdk 2.20.1 in their Deno configurations and locks. For a new development project, deploy both functions after applying the application migrations, then run supabase/setup/call-worker-cron.sql in a trusted database session with sathchalo.call_worker_url set to that project's HTTPS call-worker URL. The setup accepts only a standard Supabase project host and refuses changes while calling is enabled. It installs the available free pg_cron/pg_net extensions, creates or rotates an encrypted Vault seed inside the database and schedules one private SQL tick per second. Never select the seed or send it to a client.

The managed pg_net queue has platform-owned PUBLIC table grants that the project postgres role cannot remove. Its schema is confirmed unavailable through the app REST API (406). Dispatch therefore contains only a random thirty-second proof derived inside the database; the permanent Vault seed never enters the queue. Service-role RPCs separately require the current proof. Queue ACLs are not described as sealed. Do not expose the net or private schemas in API settings.

The scheduler dispatches at most once per five seconds when a call or due cleanup exists; it makes no idle HTTP keepalive calls. Foreground invitation attempts can request a bounded wake, but only a successful real worker run updates worker health. New admission requires enabled service, a recent scheduler tick and a successful worker within fifteen seconds. An unavailable provider/worker fails closed.

## Admission and cleanup

Admission first creates a twenty-second server-only ticket under the same eligibility and booking locks as call actions. It creates an idempotent two-person room, signs a token and rechecks the ticket before returning access. Identities are p0/p1 inside a unique sc-callUUID room, with no account name, contact details, evidence or profile metadata sent to LiveKit. Voice may publish microphone only; video may publish microphone/camera. Data publishing and administrative/recording grants are absent. No room token is returned before recipient acceptance.

Ending, blocking, revocation and expiry queue cleanup. The worker explicitly removes/revokes both identities, then deletes the room. A revision-bound acknowledgment cannot erase newer cleanup work. It repeats revocation every thirty seconds for twelve minutes, covering automatically refreshed provider tokens; an expired join JWT alone does not terminate an existing connection.

The pilot permits two concurrent calls globally, sixty invitations per UTC month, three invitations/minute/caller, twelve ticket preparations/minute/actor and bounded retained records. Calls last up to five minutes; cleanup starts thirty seconds before the database deadline to leave provider-request headroom. The worker ends unattended joins after twenty seconds and ends an established call when either participant leaves. Provider/network outages still require explicit integration/failure testing; no absolute outage-time disconnection guarantee is claimed.

## Verification

Run npm run check:calls for thirteen anonymous RPC denials, unauthenticated endpoint denials and the managed-queue API boundary. Metadata checks are supabase/checks/call-admission.sql and call-worker.sql. Wake the real worker before checking its freshness: idle health intentionally becomes stale without spending Edge invocations. Do not manually enable the media switch to bypass a failed check.

Backend tests: npm run test:db and npm run test:db:race. Deno adapter tests use the function's Deno configuration and allow only LIVEKIT_URL, LIVEKIT_API_KEY, LIVEKIT_API_SECRET and BUF_BIGINT_DISABLE environment access. They use synthetic credentials and stub provider HTTP, with no network or capture permission. Deno check must pass for both endpoints.

Remaining acceptance: approved centered caller UI; camera/microphone denial, mute/speaker/camera/end and audio fallback; account/background cleanup; actual two-party voice/video; live block/revocation and cap enforcement; reconnect; physical-device timing and negotiated resolution. No HD or latency result is claimed until measured.

Initial Android permissions (11 December): a system permission dialog may temporarily move AppState out of active. Pending initial setup with no Room pauses refresh and waits for foreground before admission/capture. The wait is abortable and bounded to two seconds after a grant. Denial/timeout does not start capture. Existing media still stops immediately on background/account exit. Eight adapter tests pass; actual paired acceptance remains open and calling remains disabled.

Live evidence, 11 December: synthetic emulator/browser voice reached Connected with remote audio and mute/unmute/end; provider observed both video peers publishing audio/video. Receiving video/HD/latency remain unverified. A later completed ride/expired pending booking correctly removed access; no history was reset. Its four rooms are absent and the gate disabled. See TEST_REPORT for helper failures and explicit same-reference reconciliation. Use a fresh synthetic fixture for remaining media checks; do not enable generally on publication evidence alone.

14 December admission update: only room creation has a four-second provider
timeout. Worker health/participant reads and cleanup retain 1.5 seconds per
request; no failover, token lifetime, final authorization or cap changed.
Four offline adapter cases include delayed room creation and unchanged short
cleanup timeout; thirteen HTTP boundary cases and Deno check/lint pass. The
existing APK uses the deployed server correction without reinstalling.
