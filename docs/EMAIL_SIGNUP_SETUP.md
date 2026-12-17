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
   current redirects and provisioned password access. SMTP alone does not enable
   public email signup; the reviewed server admission policy must be updated too.
6. Confirm only “SMTP saved” to the developer. Do not send its password, app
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

Current state: owner requested guidance; SMTP is not yet confirmed configured or
tested. Public email registration remains disabled. Existing Google/provisioned
sign-in continues to work. Never mark email delivery as accepted from settings alone.
