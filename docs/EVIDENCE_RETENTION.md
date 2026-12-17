# Raw verification evidence retention

The development worker and hourly SQL schedule are deployed. **Deletion is
disabled.** The inventory dry run found zero due, held or purged requests.
No hosted file was deleted by implementation or public authorization tests.

The additive migrations are `20261213000600_private_evidence_retention.sql`
and `20261214000100_retention_delivery_guard.sql`. The second adds a final
per-removal authorization check without rewriting the already-applied first
migration. All 28 development migrations are recorded after a matching deployed
schema audit. See OPERATIONS.md before future deployment; do not reapply them.

The worker selects at most five final-reviewed student/driver requests per run.
Both the final review timestamp and deletion deadline must be at least 30 days
old/due. Pending, held and already-purged evidence is excluded. Paths come only
from canonical private document metadata; clients cannot choose files.

An hourly private SQL check makes no idle HTTP call. When enabled and work is
due, it generates a random 30-second one-use proof; only its hash is stored in
the private control row. The fixed project endpoint receives that proof, never
a permanent service credential. Managed HTTP queue grants are platform-owned;
the queue/private schemas must remain outside REST exposure. A 120-second
exclusive lease bounds work. The worker rechecks enabled/due/current job and
ten-second cleanup headroom before each Storage call.

Deletion uses the Storage API, never SQL deletion of hosted `storage.objects`.
Completion verifies canonical objects are absent, then atomically records the
purge timestamp and one audit. Verification decisions, identities and minimum
document metadata are retained; deleting images does not revoke approval or
grant another permission. Ambiguous failures leave completion unconfirmed and
retry the same canonical paths later. No image/path or credential enters the
HTTP response, logs, app or repository.

Authorized operators place an approved hold in the existing private review
decision before deletion is claimed. A hold statement and claim serialize;
an already-claimed deletion rejects late hold changes until its lease ends.
Pausing stops future claims and subsequent removals; an external Storage call
already in flight cannot be recalled. University appeal/legal-retention policy
must be approved before real data is collected.

Run `npm run check:retention` for six public denials and use
`supabase/checks/evidence-retention.sql` for ten hosted metadata flags. Local
coverage includes SQL/HTTP guards, canonical path validation, actual hold/claim
concurrency and partial-failure handling. Deno check/lint pass. See TEST_REPORT.

Before enabling deletion, review the due/held inventory, confirm the approved
retention policy and scope, and obtain the owner's authorization for the
concrete deletion operation under AGENTS.md. This deployment does not enable
deletion, alter a hold, export evidence or change a review date. Other private
message/call/backup expiry remains a university policy decision; no arbitrary
history deletion is added.
