# Free confirmation-email setup

Google registration works without SMTP. Email/password self-registration needs
a sender that can deliver confirmation mail to university addresses. The default
Supabase sender is limited to project-team addresses; it is not a general student
mail service. Keep confirmation enabled. Do not enter SMTP credentials in Expo,
the app `.env`, GitHub or chat.

## Use an existing authorized mailbox

1. Choose a university/project mailbox you are authorized to use for automated
   confirmation mail. Ask its administrator whether SMTP sending is permitted.
   No new paid mailbox, domain or subscription is required for this option.
2. Obtain that provider's SMTP host, secure port, username and mail/app password.
   Keep these values private. Use the provider's documented settings.
3. In the existing development Supabase project, open Authentication → Email →
   SMTP Settings (or Email → SMTP in the current dashboard) and enable custom SMTP.
4. Sender name: SathChalo. Sender email: the exact authorized sending mailbox.
   Enter its host, port, username and SMTP/app password directly in the dashboard.
   Save. Do not substitute your normal login password if an app password is required.
5. Keep Confirm email enabled. Preserve Google, both existing authentication hooks,
   current redirects and provisioned password access. Under Email Templates →
   Confirm signup, save the contents of `supabase/setup/confirm-email.html`.
   It contains `{{ .Token }}`, which sends a code entered inside the app instead
   of a link to localhost. Custom SMTP is needed to edit templates on newer Free
   projects; do not upgrade plans to unlock templates.
6. Confirm only “SMTP and code template saved” to the developer. Do not send its password, app
   password, mail contents or a confirmation link. The next acceptance step is
   one privately entered university address and receipt/confirmation in the app.
7. Check spam and provider sending limits. If the organization blocks automated
   SMTP or university delivery fails, retain Google signup for the beta. Do not
   disable confirmation or turn on billing to bypass it.

## Existing Gmail mailbox, when permitted

For a small controlled academic test, an existing authorized Gmail sender can
use `smtp.gmail.com`, port `465`, the full sender email as username and an app
password. Turn on Google 2-Step Verification, then privately open
https://myaccount.google.com/apppasswords and create a dedicated SathChalo SMTP
app password. Put it only in the Supabase SMTP password field. School/work
accounts, Advanced Protection or an organization's policy may hide app passwords;
ask the mail administrator rather than weakening those controls. This mailbox is
the mail sender; registrants still need eligible `.edu.pk` university addresses.
This is a limited beta sender, not an institutional bulk-email arrangement.

Official references checked 17 December 2026:
- https://supabase.com/docs/guides/auth/auth-smtp
- https://support.google.com/accounts/answer/185833
- https://support.google.com/mail/answer/7126229

## App and server implementation

Get started → choose University/Campus → Use university email opens the signup
form. It accepts a `.edu.pk` email and a 12–128-character password, then asks for
the confirmation code. Confirmation opens Home with no student/driver approval;
the campus choice pre-fills the later application. Resend has a 60-second client
cooldown, with provider rate limits still authoritative. Existing sign-in uses
the confirmed email and password. Passwords/codes are not saved in preferences.

Migration `20261217000100` extends the existing two hook names; no hook replacement
in the dashboard is needed. Admission is disabled by default. It shares the
existing 30-account reservation lock/cap with Google and records which new public
accounts must have a confirmed, matching university email at token issuance and
refresh. Existing provisioned staff accounts are preserved. Clients cannot alter
the gate, invoke the hooks or write admission records. Confirmed email is account
ownership only; student/driver/staff privileges remain separately enforced.

After sender/template setup is privately confirmed, the trusted operator checks
the public readiness and provider configuration, enables only
`sathchalo_private.email_auth_control`, and the owner tests one real confirmation
delivery privately. Keep the gate off outside that acceptance test if sending is
not working. Enabling the gate grants no application approval or staff role.

```powershell
node --env-file-if-exists=.env scripts/check-email-signup.mjs
```

Current state22 December: owner configured Gmail SMTP and saved templates, then
explicitly approved the existing signup switch/audit activation. Public email
registration is now ON; confirmation remains required. Owner confirms numeric
reset-code delivery, password update and new-password Home on the PC preview.
Fresh unused-address signup and physical-phone OTP/reset remain unverified.
Google/provisioned login continues to work. No new sender account is necessary:
an existing authorized project mailbox can send the confirmations. Never mark
email delivery as accepted from settings alone.

22 December: owner reports Gmail SMTP saved. Detailed audit, exact subjects/HTML
and dashboard steps are now in AUTH_AUDIT.md and AUTH_EMAIL_TEMPLATES.md.
The narrow signup activation was applied only after explicit owner approval;
no other live settings were changed by the agent. Reset OTP requires beta.6 or
the updated PC preview. Beta.5 has no recovery screen. Check the audit for current
acceptance limits and the earlier duplicate-address/link-template troubleshooting.
