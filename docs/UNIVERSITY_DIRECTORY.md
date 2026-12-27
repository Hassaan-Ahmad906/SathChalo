# Pakistan university and campus directory

## 28 December official-campus supplement

The original HEC snapshot is preserved. A separately reviewed supplement adds
10 named campus/teaching-site records, eight selectable. Combined coverage is
**286 university records / 497 location records**, with **285 universities /
411 locations selectable**. No additional distinct HEC university was verified
beyond the baseline; names are not invented to increase a count. Acronym/city
search now finds familiar names such as FAST Lahore, NUST, PU/PUCIT and UET
while choosing the exact official provider ID. Existing campuses/roles/approvals
are not renamed, moved or overwritten.

New selectable sites are Punjab University Allama Iqbal and Quaid-e-Azam, NUST
CEME/MCS/PNEC/MCE/CAE, and FAST Karachi City. Pothohar remains review-required
until its eligibility is confirmed; Sir Syed Khanspur is a field facility and
is not enabled as a regular teaching-campus enrollment choice. Existing HEC
conditional/restricted entries remain inactive despite university marketing pages.

Official sources checked 28 December:

- [Punjab University campuses](https://www.pu.edu.pk/page/show/Campuses.html)
- [PU Pothohar](https://www.pu.edu.pk/home/campus/6)
- [PU Khanspur field facility](https://campus.khanspur.pu.edu.pk/)
- [NUST institutions and programmes](https://nust.edu.pk/admissions/undergraduates/list-of-ug-programmes-and-institutions/)
- [FAST official campus addresses](https://cfd.nu.edu.pk/wp-content/uploads/2024/11/NUCES-Brand-Identity-Guideline-v1.1_compressed.pdf)

Source metadata lives in `data/pakistan-campus-supplement.json`; reproduce with
`node scripts/build-campus-supplement.mjs --check` and
`node scripts/build-university-search.mjs --check`. Apply only the new reviewed
`supabase/setup/pakistan-campus-supplement.sql` to development. The transaction
checks active exact parents and refuses differences in existing target rows;
replays are idempotent. It changes public catalogue data only, no schema/Auth
setting, staff grant, student approval or existing profile. The public read-only
directory audit checks both snapshots. Local database tests verify replay,
exact parents, eight public additions and two hidden sites.

## Preserved 17 December baseline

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
