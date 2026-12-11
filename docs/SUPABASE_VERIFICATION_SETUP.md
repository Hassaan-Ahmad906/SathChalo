# Development verification setup

These steps connect the tested backend to your existing Supabase **development/test** project. Use synthetic accounts and evidence. Keep Free billing disabled. No password or server key needs to be sent in chat. Mobile onboarding and staff review are still being implemented; deploying this function does not approve a student.

## 1. Apply the three migrations

Open [Supabase Dashboard](https://supabase.com/dashboard), select the SathChalo test project, then choose **SQL Editor → New query**. Open each local file, copy its complete SQL into a separate query and run in this order:

1. [University/profile foundation](../supabase/migrations/20261201000100_university_profile_foundation.sql)
2. [Private student verification](../supabase/migrations/20261201000200_private_student_verification.sql)
3. [Upload admission and cleanup](../supabase/migrations/20261201000300_verification_upload_admission.sql)

Each file is transactional. Stop if any reports an error; share the error text with credentials and identity data removed. Do not run files from `supabase/tests`, rerun successful migrations, or paste any secret into the SQL Editor. If these migrations were previously applied, check existing tables/history before continuing. Keep dated SQL queries as your development deployment record when using the dashboard.

Run this read-only query afterward:

```sql
select id, public, file_size_limit, allowed_mime_types
from storage.buckets where id = 'verification-evidence';
select tablename, rowsecurity from pg_tables
where schemaname = 'public' and tablename in
  ('universities','campuses','profiles','staff_assignments','audit_logs','verification_requests');
```

Expected: one private bucket (`public = false`), limit `500000`, JPEG/PNG only; all six public tables have `rowsecurity = true`. The directory starts empty: approved university/campus records must be added through the controlled staff setup before a profile can be submitted. Do not grant clients additional table or Storage privileges to work around an empty directory.

For this **synthetic development demo only**, run [demo-directory.sql](../supabase/development/demo-directory.sql) in a new SQL query after the migrations. It adds two explicitly fictional institutions/campuses so you can test the profile form without claiming a real university is onboarded. It preserves existing records when rerun and grants no roles or approvals. Actual institutions and scoped staff setup remain separate work.

In the updated Android app, sign in, choose **Student verification**, enter a fictional full name/roll number, select a demo university/campus and tap **Save profile**, then **Continue**. The remaining steps collect private details, both CNIC sides, all applicable student-card sides, address evidence/declaration and final accuracy/consent. Photos can be chosen or captured, previewed, replaced or removed. A university-authorized address confirmation can be used when an appropriate bill is unavailable. Submission remains pending until an authorized reviewer decides. Use only synthetic data for this development pilot. The current provisioned account supplies the read-only university email.

## 2. Authenticate the CLI locally

In PowerShell, inside this project folder:

```powershell
npx.cmd --yes supabase@3.5.0 login
```

Complete the provider login locally. Never send its access token here. Obtain the non-secret **Project ID/reference** from the selected project's settings and use it instead of `YOUR_PROJECT_REF` below. Deploy directly by reference; no database password is needed for these function/secret commands.

## 3. Prepare and upload server secrets

```powershell
node scripts/prepare-verification-secrets.mjs
npx.cmd --yes supabase@3.5.0 secrets set --env-file .cache/supabase/verification-secrets.env --remote=YOUR_PROJECT_REF
```

The script creates two independent random 32-byte keys in an ignored local file and prints only its location. It refuses to overwrite an existing file. Keep these values out of `.env`, `EXPO_PUBLIC_*`, Git, screenshots and chat. Supabase supplies the server's service-role key automatically; do not copy it into the app. Store a secure backup of the encryption/HMAC keys before collecting data; losing the encryption key loses access to the encrypted identity. Follow DEC-020 before any key rotation.

`VERIFICATION_ALLOWED_ORIGINS` allows only the local web preview at `http://localhost:8083`; native Android sends no browser Origin. Add another exact trusted preview origin only if needed. No wildcard is used. Protect the ignored local secret file using your Windows account's permissions.

## 4. Deploy the endpoint

```powershell
npx.cmd --yes supabase@3.5.0 functions deploy submit-student-verification --remote=YOUR_PROJECT_REF --use-api --yes
```

The repository disables the gateway's legacy JWT check for this function because the handler verifies every POST bearer token with `auth.getUser`. This supports asymmetric signing keys. Do not remove that server authentication check. Server secrets are read only by the Edge runtime. See [Supabase JWT authentication](https://supabase.com/docs/guides/functions/auth-legacy-jwt) and [function secrets](https://supabase.com/docs/guides/functions/secrets).

The function accepts multipart fields `identity` (JSON including `consentAccepted`, `addressConfirmed` and `detailsAccurate`, all explicitly true), `studentCardHasBack` (`true`/`false`), `cnic_front`, `cnic_back`, `student_card_front`, `address_proof`, and `student_card_back` when applicable. It derives the account ID from the verified token and chooses its own request ID. Files are JPEG or supported non-interlaced 8-bit PNG, at most 500,000 bytes each, 200–2000 pixels on each side and at most two megapixels. JPEG pixels are decoded and re-encoded; PNG checks CRCs and bounded decompressed scanlines. Metadata is removed. Readability, document validity and whether a card has a reverse side still require staff review; format validation cannot establish identity.

## 5. Verify before connecting real data

Run `npm.cmd run test:db` for local SQL, cryptographic, image and HTTP contract tests. `npm.cmd run check:verification` repeats seven public hosted checks, including the decision endpoint's exact method response and missing-auth denial. To inspect only security configuration through your existing CLI login:

```powershell
npx.cmd --yes supabase@3.5.0 db query --remote=YOUR_PROJECT_REF --read-only --file supabase/checks/verification-security.sql --output json
```

All twelve metadata flags passed on 2 December, and the four required server secret names are configured; values and digests were not printed. These results do not prove authenticated uploads or cross-account policy behavior. Verify the remaining hosted behavior through the app using synthetic accounts: missing/invalid evidence must not submit, successful submission must remain `pending`, and foreign-account/direct Storage reads must be denied. Do not weaken RLS to make a test pass. Live native submission is awaiting the user's local synthetic-account sign-in.

For server runtime checks, independently of the mobile TypeScript project:

```powershell
npx.cmd --yes deno@2.9.6 check --config supabase/functions/submit-student-verification/deno.json supabase/functions/submit-student-verification/index.ts
npx.cmd --yes deno@2.9.6 lint supabase/functions
npx.cmd --yes deno@2.9.6 test --config supabase/functions/submit-student-verification/deno.json supabase/tests/evidence-image.test.mjs supabase/tests/verification-handler.test.mjs
```

The Free Edge runtime has [256 MB memory and a two-second CPU budget](https://supabase.com/docs/guides/functions/limits). Measure a complete five-image submission on the hosted project before pilot use. Compression and serialized decoding reduce resource use, but local Node timings do not prove hosted performance. Scheduled cleanup/reconciliation for interrupted uploads and deletion of reviewed raw documents after 30 days remain release requirements.

## Staff decision endpoint

The decision-only `review-student-verification` function is deployed. It uses the platform's existing server environment and trusted preview origins; no new app credential is needed. JWT gateway verification is disabled only because the handler verifies both online account status and signed claims itself, including TOTP AAL2. The service-only SQL transaction still checks campus authority. No roles or student decisions were provisioned during deployment.

Runtime checks:

```powershell
npx.cmd --yes deno@2.9.6 check --config supabase/functions/review-student-verification/deno.json supabase/functions/review-student-verification/index.ts
npx.cmd --yes deno@2.9.6 test --allow-env --allow-read --config supabase/functions/review-student-verification/deno.json supabase/tests/staff-review-handler.test.mjs
```

Live staff testing needs a separate confirmed synthetic reviewer and an explicitly agreed campus assignment, followed by TOTP enrollment/challenge in the upcoming app flow. Keep passwords, QR seeds and recovery material out of chat/Git. The current endpoint does not provide an enrollment UI or private document viewer, and deployment does not authorize a normal student account to approve applications.
