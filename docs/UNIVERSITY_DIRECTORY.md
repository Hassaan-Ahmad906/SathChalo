# Pakistan university and campus directory

The public HEC university and recognized-campus listings were checked on
17 December 2026. The reviewed snapshot contains 286 university records and
487 campus/location records, including a main-location entry for each university.
285 universities and 403 campus locations are selectable. Historical, restricted,
conditional, uncertain and study-centre records are retained in the dataset but
are not selectable. This is a sourced catalogue, not a claim that every teaching
site is covered or every listed institution participates in SathChalo.

Sources:
- https://www.hec.gov.pk/english/universities/pages/recognised.aspx
- https://www.hec.gov.pk/english/universities/Pages/DAIs/HEC-recognized-Campuses.aspx

`data/pakistan-universities.json` records source URLs, snapshot hashes, status,
explicit parent mappings and excluded overseas locations. Parent matches were
reviewed against the source names; fuzzy matching is not used during import.
Program-limited or date-limited sites require a fresh institutional review before
activation. Main location is labelled Main campus; it does not invent a street
address or a named internal campus that the source did not supply.

Generate and validate the additive import:

```powershell
node scripts/build-university-directory.mjs --check
node --test supabase/tests/university-directory.test.mjs
```

The trusted operator applies `supabase/setup/pakistan-directory.sql` to the
development database using the authenticated CLI. It inserts deterministic IDs
and skips already-present IDs. It never updates or deletes existing records;
unexpected conflicting slugs fail the transaction. Schema migrations and their
history are unchanged by this data-only import. Do not rerun an edited snapshot
as a silent update; review future corrections as a separate task.

Verify only the public catalogue after import:

```powershell
node --env-file-if-exists=.env scripts/check-university-directory.mjs
```

Existing synthetic-campus IDs, user profiles, reviews, staff grants and trip data
are preserved. Selecting an institution does not grant enrollment, ride access or
staff authority. Reviewers and coordinators retain exact assigned campus scopes;
system administrators may assign a confirmed account to a particular campus.
No accounts, roles, approvals or official work contacts are created by this import.
