# Architecture baseline

Status: entry UI and provisioned authentication client implemented; most backend boundaries remain planned. No verified native application or database schema is deployed by this work. The configured Supabase Auth endpoint responds, but positive real-account/device validation is pending.

## Client structure

Keep Expo Router route files thin. Proposed folders, to be created during implementation:

```text
app/                         route composition and layouts
src/components/              approved reusable UI and status states
src/theme/                   Figma colors, type, spacing and radii
src/features/auth/           session, sign-in and provisioned fallback
src/features/verification/   private forms, documents and review status
src/features/rides/          vehicles, route search and publication
src/features/bookings/       requests, decisions and trip state
src/features/communication/  persisted chat and authorized foreground calls
src/features/staff/          scoped reviews, moderation, aggregates and audit
src/lib/                     narrow provider clients and public configuration
supabase/migrations/         ordered schema, constraints, RPCs and RLS
supabase/functions/          privileged workflows and provider integrations
docs/                        current state, decisions, setup and test evidence
```

Do not implement UI-only authorization. Treat remote data as untrusted and minimize sensitive values retained on the device. Logout clears the session and user-specific state; no private image paths or identity data in analytics/logs. Persistence and token handling must follow current provider guidance at implementation.

## Data and authorization boundaries

Target universities across Pakistan using data-driven university/campus associations and authorized reviewer scopes. PUCIT is the team's sample context, not a hardcoded login or enrollment condition. Preserve tenant isolation when extending the original single-campus pilot model; do not interpret a university selection as approval.

Current authentication: Supabase password sign-in; native SecureStore persistence; browser-only in-memory session storage; server validation on restore and refresh tied to app lifecycle. Public configuration accepts an HTTPS origin and a current publishable key; app config rejects secret/service-role keys before bundling. No token is written to browser local/session storage. Theme choice is nonsensitive and stored separately. Local sign-out clears this device's session; server-side refresh-token revocation is attempted, and already issued JWTs retain their normal expiry. University and staff privileges still require the upcoming database/RLS checks.

- Supabase Auth identifies the account; university review separately establishes student access.
- PostgreSQL constraints, RLS and authorized RPCs enforce campus scope, ownership and state transitions.
- Private identities and driver credentials are separate from public profile records.
- Private Storage holds readable compressed evidence; metadata identifies purpose, owner and request. Review access is short-lived and audited.
- Student approval, valid licence and approved vehicle are rechecked before driving operations. Material identity/address changes and expiry restrict the affected functions.
- Staff TOTP MFA and campus scope are checked for privileged work. A reviewer cannot approve their own driver application.

The twenty proposed tables in PROJECT_SPEC.md are the schema starting point, not a claim of migrations already written. preferences is stretch. Operational support structures such as an outbox or idempotency records may be added only where needed to implement the existing behavior; record schema decisions and keep migrations ordered.

## Booking correctness

Pending requests do not reserve seats. Acceptance locks the ride, checks eligibility and capacity, and confirms/decrements in one transaction. Uniqueness prevents duplicate active bookings and self-booking. The chosen pickup must belong to the ride. Release a confirmed seat once on eligible cancellation. Driver cancellation atomically closes active bookings. Dispatch notifications only after commit using a retryable outbox or equivalent.

Never silently edit agreed route/time/contribution terms. Use cancellation/rebooking or explicit reconfirmation. Contribution values use fixed-precision PKR, displayed before requesting; payment is outside the app.

## Communication

Persist messages and synchronize missed messages using booking-scoped authorized private channels and client-generated deduplication IDs. Unread counts and timestamps are required; typing/presence/read receipts are stretch.

LiveKit carries foreground one-to-one media. The backend checks verified participants, eligible booking, block/suspension status and acceptance before issuing short-lived room-scoped tokens. Enforce two participants and a five-minute cap. Blocking, suspension or other revocation must remove active media access server-side and deny future tokens/messages; expiring a UI session alone is insufficient.

Adaptive 720p is a target with audio fallback, not a guarantee. No recording or telephony. Keep call initiation unavailable during active driving and show the pull-over reminder. Completed trips retain read-only history; closed/rejected/cancelled/expired bookings cannot start new communication. Push contains minimal notification metadata, not identity documents or message secrets.

## Privacy and retention

Use public pickup landmarks and coarse discovery areas. Residential addresses, CNICs and licence images never become ride-card, map, push or chat data. Raw verification evidence is normally removed thirty days after final review, subject to an approved appeal/retention need. University policy must define remaining message/call metadata, deletion and backup retention before real deployment.

## Required proof before claiming readiness

Validate migrations/RLS locally or in an authorized disposable development environment before remote application. Exercise concurrent final-seat acceptance, cross-campus denial, document isolation and block/suspension revocation. Measure chat/calls on two physical phones over Wi-Fi/mobile and poor connectivity. Record actual failures and negotiated resolution; simulated checks cannot prove media quality or security enforcement.

## Implemented ride publication boundary (DB-09)

The first ride migration now exists: protected publication, immutable terms, ordered public landmarks, private idempotency receipts and same-campus eligible list discovery. API roles have no direct table grants; security-definer RPCs use fixed pg_catalog search_path and derive auth.uid/scope. Publication serializes each driver's retries with the existing profile -> directory -> credential -> vehicle locking order. Search returns a limited display DTO and rechecks current/departure eligibility. No private residential address or evidence source is exposed. Booking/notification/communication tables and their authorization remain planned; no pending seat reservation or fake booking is implied.

## Implemented atomic seat boundary (DB-10)

Protected request/accept/reject/cancel RPCs now implement unreserved pending requests, verified same-campus granting, ordered eligibility locks, ride-row serialization, once-only confirmed cancellation, active uniqueness and immutable agreed contribution. Private operation receipts make exact retries safe and report current state. Notifications and a private retry outbox commit with the booking/seat/audit; owner RLS/column-whitelisted reads expose no message, address, evidence or contact fields. Dispatch and mobile Inbox are not yet implemented. Original parties retain narrow withdrawal/rejection access after expiry; they cannot gain seats or inspect new private data. Seven separate-connection PostgreSQL lock races pass. Ride lifecycle, scoped participant history/read reconciliation and UI integration remain next.

DB-11 adds driver-owned trip cancellation/start/completion and bounded participant/detail/history/operation reconciliation. A start requires locked current approvals; closure only removes access. Pending requests expire at start; completion retains occupied-seat utilization. Historical ownership does not enable cross-campus discovery, private evidence or new communication. Notification uniqueness is recipient/booking/event type, preserving distinct confirmation/start events.

## Mobile ride integration (RIDE-01)

Account-gated routes delegate all granting/state changes to protected RPCs. The client bounds and whitelists DTOs, uses current-session account checks and an abort/generation lifecycle controller, and performs no automatic mutation retry. Unknown outcomes retain an in-memory operation handle for explicit owner/kind resolution; participant snapshots clear on blur/background/new reads. Native/web operation IDs use the existing Expo implementation. The real-client/actual-SQL contract test and real native synthetic publication/cancellation cover transport beyond isolated fixtures. Map/ranking/media/FCM integration remain separate.
