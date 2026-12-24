# Development reviewer account and authenticator

Current 24 December guide: student and separate driver/vehicle review are
implemented, and prior live synthetic reviews/MFA acceptance are recorded in
TEST_REPORT.md. Use the same development project with synthetic accounts and
evidence only. Account creation does not assign a staff role or approve a student.
Existing account/assignment history below is not a claim that a lease remains
active today. Check current role, exact campus and expiry in Staff workspace;
renewal requires an authorized administrator, never a client-side bypass.

## Create the separate reviewer

1. Open [Supabase Dashboard](https://supabase.com/dashboard) and select the SathChalo development project.
2. Open **Authentication → Users → Add user → Create new user**.
3. Use a separate synthetic address, for example `reviewer.demo@example.edu`.
4. Choose a strong password, save it privately and enable **Auto Confirm User** for this development account.
5. Create the user, open its details and copy **User UID**.
6. Give the project owner/agent only that UID and the authorized pilot campus, or explicitly confirm **same campus as the test student**. Do not share the password.

The agreed campus-specific `university_admin` assignment must be provisioned through the trusted development setup. Do not put a role in user metadata, approve the reviewer's own student application, grant normal clients a review RPC, or give a global system-admin role as a shortcut. On 4 December 2026, the owner supplied a corrected, separate reviewer UID after the first UID matched the pending student. The confirmed account received an audited, 14-day assignment for Demo Main Campus at Demo Lahore University (fictional). No student approval or global role was granted. Account identifiers remain in ignored local setup files.

## Set up TOTP in the app

After the campus assignment exists:

1. Sign out of the student account, then sign in with the separate reviewer account directly in the app.
2. Open **Staff workspace** from Account support. It appears only for an active assignment in the active directory.
3. Choose **Set up authenticator**. Scan the QR with your TOTP authenticator, or reveal the setup key and enter it manually. Keep the QR/key private; do not send either in chat or capture it in a shared screenshot.
4. Type the current six-digit code into the app and choose **Verify & enter workspace**.
5. The app shows the verified authenticator and your assigned roles. Later sign-ins require a current authenticator code.

Setup material stays in component memory and is cleared on leaving or successful verification. No external QR-generation service is used. If setup was interrupted, **Restart incomplete setup** removes only unverified SathChalo factors; it does not remove verified or unrelated authenticators. Account recovery goes through the authorized administrator rather than bypassing MFA.

After authenticator verification, a campus university-admin assignment exposes **Review student applications**. The pending queue includes only applications authorized by the backend. Open an applicant, explicitly inspect private identity, and open the required document sides. Previews stay in memory, use contain sizing with an enlarge/fit control, and expire after at most 30 seconds. Leaving, backgrounding, expiry or denied authorization clears private content; refresh the queue to reacquire current access.

Choose **Record review decision**. Approval requires all six manual review confirmations, all applicable evidence, a valid future date from university records, then **Confirm student approval**. The date ends at 23:59:59 Pakistan time. Approval grants student access only. To request corrections, choose **Request changes / reject**, select actionable guidance and send the resubmission request. This records a rejected request with guidance; the student can resubmit. No arbitrary private reason text is logged. A successful server response shows Decision recorded. A timeout or conflicting result clears private state and requires queue refresh; the app does not automatically retry or claim success.

Deployed server endpoints independently verify signed AAL2 and current campus
authorization regardless of the client display. Prior live synthetic student,
driver and moderation decisions are recorded in TEST_REPORT.md; these features
are implemented. Browser fixtures validate contracts but do not substitute for
fresh private MFA, actual institutional authority or complete physical-device
acceptance. Each real campus needs its own explicit reviewer assignment and
published office contact. Selecting a university at signup never appoints staff.
See ACCOUNT_SETUP_GUIDE.md for reviewer/coordinator/system-administrator boundaries.
