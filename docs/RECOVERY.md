# Synthetic recovery drill

Run `npm run test:recovery` with the existing local Docker engine. It uses the
checksum-pinned PostgreSQL 17.12 image in a disposable read-only container with
temporary filesystems, no host mounts/ports and no network. It does not load
`.env`, access hosted Supabase, export real identities or need a paid backup plan.

The drill installs all migrations into a new local database, creates synthetic
users and a confirmed booking/message, exports with `pg_dump`, and restores
into a second empty database. The completed drill preserved in the 17 December log
matches 55 table-content fingerprints, including the university catalogue and
email-admission policy state. RLS, cross-campus denial, private identity denial,
exact acceptance retry and seat restoration after cancellation pass. This is
recorded synthetic recovery evidence, not a new hosted backup or a 24 December
rerun; today's documentation/browser-test changes do not change the schema. The dump stays in process memory and the
test-owned container/data are removed in `finally`.

This proves application-schema/data recovery with synthetic provider fixtures.
It does not prove hosted Supabase Auth/Vault recovery, Storage binary backup,
encryption-key recovery or point-in-time recovery. Auth/storage/realtime in the
drill are deliberately minimal local stand-ins. Server secrets and keys must
remain in the provider or separately approved secure custody, never Git or
the APK. A database dump contains private data and must never be public.

Before a real deployment, agree the retention/backup policy with the university.
For the academic pilot, export only explicitly approved synthetic data to an
ignored access-controlled local location. Inventory Storage objects separately;
a database dump backs up object metadata, not file contents. Use the installed
provider CLI/dashboard's documented export process, restore to a separate
development project, reapply private bucket restrictions and server secrets
through secure configuration, and verify RLS/tenant/booking checks before use.
Never restore over the current project or re-enable notifications/calls during
a recovery drill. No managed/paid backup or automatic billing is configured.
