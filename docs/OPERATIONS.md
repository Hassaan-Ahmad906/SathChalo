# Development operations and current handoff

Updated 14 December 2026. Use the configured synthetic development project.
Operator commands use the existing authenticated CLI; private values are never
printed or requested in chat.

## Schema and migration history

`npm run check:schema` builds an isolated reference from the ordered migrations
and compares 999 deployed metadata contracts: function definitions/authority,
tables/views, column types/defaults/nullability/grants, constraints/index validity,
triggers, RLS and enums. No application row or function body leaves the hosted
database. Whitespace-normalized hashes are compared. Three scheduler function
bodies use their dedicated worker checks; this audit is not a provider-config
or data-integrity proof. PostgreSQL 18's extra NOT NULL catalog rows are covered
by column attnotnull, avoiding a false difference against the hosted version.

On 14 December, all 982 baseline contracts matched. A fresh audit then preceded
the official CLI's migration-history repair: **28 already-applied versions recorded**, no
application DDL reapplied and no application data changed. `npm run check:history`
now reports 29/29 matched after the Google policy addition. Earlier dated notes
saying history is unreconciled are superseded by this result.

For future changes, add an ordered migration and test it before applying only
the new development change. Check source/status/history before deployment.
The history helper is read-only by default. Its explicit `--repair` mode refuses
unknown remote versions and requires a fresh matching schema audit; it is for
verified manual historical applications, never a substitute for applying code.
Do not reapply the current baseline merely to populate the history table.

## Pilot budget inventory

`npm run check:pilot` reads aggregate counts only. Snapshot: 4 accounts, 2 student
profiles, 9 retained rides, 6 bookings, 14 evidence objects / 281,091 bytes and
19,265,203 database bytes. No active calls or push devices were present at that
snapshot. Nothing crossed the 50% review or 80% discretionary-pause thresholds.

Media is tracked separately: 37/60 monthly invitations after final QA reaches
the 50% review threshold, below 80% discretionary pause. All 29 scoped synthetic
rooms across both fixtures are absent. No more optional calls planned;
provider usage/downstream dashboards still need owner review. No billing was enabled.

The targets are 30 accounts, 50 rides, 100 bookings, 120 MB evidence and a
conservative 500 MB database budget. These are approved pilot controls, not a
live billing report. Provider dashboards are still needed for egress, Realtime,
Edge invocation, LiveKit participant-minutes/downstream and MapTiler requests.
Keep the confirmed free plans/no billing; pause optional usage at 80% rather
than purchasing an upgrade. Calls, push, upload and message guardrails remain
server-enforced. The inventory command changes no billing, permissions or data.

## Recovery and retention

The final PostgreSQL 17.12 synthetic dump/restore passes with **52 identical
tables**, retained RLS/tenant/private denial, exact retry and seat restoration.
No hosted data was exported. This does not back up hosted Auth/Vault, encryption
material or Storage binary files. See RECOVERY.md.

Evidence retention is deployed/configured but **deletion is disabled**. Its dry
run found zero due/held/completed requests. See EVIDENCE_RETENTION.md for holds,
bounded proof/lease, final authorization and approval before a concrete purge.

## Acceptance still required

The verified standalone APK and deployed implementation are for assessment QA.
Bidirectional phone/browser reception now has observed/owner-confirmed samples.
Physical-device controls/permissions/weak-network/revocation/
cap measurements and repeated latency/resolution evidence remain acceptance
tasks. Live private-MFA report dismissal and campus overview pass. A generated
test certificate is not a store release certificate. Keep the GitHub PR draft and main stable until critical
checks and the owner's release approval are complete.
