# Synthetic recovery drill

Run `npm run test:recovery` with the existing local Docker engine. It uses the
checksum-pinned PostgreSQL 17.12 image in a disposable read-only container with
temporary filesystems, no host mounts/ports and no network. It does not load
`.env`, access hosted Supabase, export real identities or need a paid backup plan.

The drill installs all migrations into a new local database, creates synthetic
users and a confirmed booking/message, exports with `pg_dump`, and restores
into a second empty database. The fresh 28 December PostgreSQL 17.12 drill
matches **65 table-content fingerprints**, including the current national
catalogue (including the official campus supplement and411 selectable locations), email admission, maps/routes and staff schema. RLS, cross-campus
and private identity denial, exact acceptance retry and seat restoration pass.
No hosted database was accessed. The dump stayed in process memory; the test-owned
container and temporary data were removed in finally. The older 17 December
55-table checkpoint remains historical, superseded by this current-schema drill.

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
