# Supabase email subjects and complete HTML

Confirm Signup and Reset Password use OTP. The other four templates are notification-only safety templates for UNUSED beta flows: they deliberately issue no actionable links/codes. Do not enable or trigger those flows. These are not functional magic-link, email-change or invitation implementations.

Reset Password requires the updated app; beta.5 has no reset screen. See AUTH_AUDIT.md before publishing templates.

## confirm-signup

Subject: **Confirm your SathChalo university email**

```html
<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Confirm your SathChalo university email</title></head>
<body style="margin:0;padding:24px 12px;background:#edf5f1;font-family:Arial,Helvetica,sans-serif;color:#10251d;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;background:#ffffff;border:1px solid #d7e5de;border-radius:16px;"><tr><td style="padding:28px;">
<p style="margin:0 0 24px;font-size:24px;font-weight:700;color:#087f6d;">SathChalo</p>
<h1 style="margin:0 0 16px;font-size:24px;line-height:32px;">Confirm your university email</h1>
<p style="margin:0 0 20px;font-size:16px;line-height:25px;">Enter this code in SathChalo → Create account → Confirmation code.</p>
<p style="margin:0 0 20px;padding:16px;background:#e9f6f0;border-radius:10px;font-size:30px;line-height:38px;font-weight:700;letter-spacing:5px;text-align:center;color:#075f50;">{{ .Token }}</p>
<p style="font-size:16px;line-height:25px;">Use the most recent code. Expired codes must be replaced by requesting a new code in the app.</p>
<p style="margin:20px 0 0;font-size:14px;line-height:22px;color:#435c50;">If you did not request an account, ignore this email. Confirming email does not approve student, driver or staff access.</p>
</td></tr></table></td></tr></table>
</body></html>
```

## reset-password

Subject: **Reset your SathChalo password**

```html
<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Reset your SathChalo password</title></head>
<body style="margin:0;padding:24px 12px;background:#edf5f1;font-family:Arial,Helvetica,sans-serif;color:#10251d;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;background:#ffffff;border:1px solid #d7e5de;border-radius:16px;"><tr><td style="padding:28px;">
<p style="margin:0 0 24px;font-size:24px;font-weight:700;color:#087f6d;">SathChalo</p>
<h1 style="margin:0 0 16px;font-size:24px;line-height:32px;">Reset your password</h1>
<p style="margin:0 0 20px;font-size:16px;line-height:25px;">Enter this code in SathChalo → Sign in → Forgot password? together with your new password.</p>
<p style="margin:0 0 20px;padding:16px;background:#e9f6f0;border-radius:10px;font-size:30px;line-height:38px;font-weight:700;letter-spacing:5px;text-align:center;color:#075f50;">{{ .Token }}</p>
<p style="font-size:16px;line-height:25px;">Use the most recent code. Expired codes must be replaced by requesting a new code in the app.</p>
<p style="margin:20px 0 0;font-size:14px;line-height:22px;color:#435c50;">Keep this code private. If you did not request a reset, ignore this email. Your password changes only after you submit a valid code and new password in the app.</p>
</td></tr></table></td></tr></table>
</body></html>
```

## magic-link

Subject: **SathChalo sign-in request**

```html
<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>SathChalo sign-in request</title></head>
<body style="margin:0;padding:24px 12px;background:#edf5f1;font-family:Arial,Helvetica,sans-serif;color:#10251d;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;background:#ffffff;border:1px solid #d7e5de;border-radius:16px;"><tr><td style="padding:28px;">
<p style="margin:0 0 24px;font-size:24px;font-weight:700;color:#087f6d;">SathChalo</p>
<h1 style="margin:0 0 16px;font-size:24px;line-height:32px;">Use the SathChalo app</h1>
<p style="margin:0 0 20px;font-size:16px;line-height:25px;">Passwordless email sign-in is not enabled in this academic beta. Open SathChalo and use Continue with Google or your existing email and password.</p>
<p style="margin:20px 0 0;font-size:14px;line-height:22px;color:#435c50;">This message contains no sign-in link or code. If you did not request sign-in, ignore it.</p>
</td></tr></table></td></tr></table>
</body></html>
```

## change-email

Subject: **SathChalo email-change request**

```html
<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>SathChalo email-change request</title></head>
<body style="margin:0;padding:24px 12px;background:#edf5f1;font-family:Arial,Helvetica,sans-serif;color:#10251d;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;background:#ffffff;border:1px solid #d7e5de;border-radius:16px;"><tr><td style="padding:28px;">
<p style="margin:0 0 24px;font-size:24px;font-weight:700;color:#087f6d;">SathChalo</p>
<h1 style="margin:0 0 16px;font-size:24px;line-height:32px;">Email change requires assistance</h1>
<p style="margin:0 0 20px;font-size:16px;line-height:25px;">Changing the account email is not available in this academic beta. Contact your assigned university reviewer through Account support in SathChalo.</p>
<p style="margin:20px 0 0;font-size:14px;line-height:22px;color:#435c50;">This message cannot confirm an email change. If this request was unexpected, report it to your reviewer.</p>
</td></tr></table></td></tr></table>
</body></html>
```

## invite-user

Subject: **SathChalo account invitation notice**

```html
<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>SathChalo account invitation notice</title></head>
<body style="margin:0;padding:24px 12px;background:#edf5f1;font-family:Arial,Helvetica,sans-serif;color:#10251d;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;background:#ffffff;border:1px solid #d7e5de;border-radius:16px;"><tr><td style="padding:28px;">
<p style="margin:0 0 24px;font-size:24px;font-weight:700;color:#087f6d;">SathChalo</p>
<h1 style="margin:0 0 16px;font-size:24px;line-height:32px;">Contact your university reviewer</h1>
<p style="margin:0 0 20px;font-size:16px;line-height:25px;">Email invitation acceptance is not available in this academic beta. Contact your assigned university reviewer for the approved account-provisioning process.</p>
<p style="margin:20px 0 0;font-size:14px;line-height:22px;color:#435c50;">This notice grants no student, driver or staff approval. Do not share passwords or authenticator codes by email.</p>
</td></tr></table></td></tr></table>
</body></html>
```

## reauthentication

Subject: **SathChalo account-security notice**

```html
<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>SathChalo account-security notice</title></head>
<body style="margin:0;padding:24px 12px;background:#edf5f1;font-family:Arial,Helvetica,sans-serif;color:#10251d;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;background:#ffffff;border:1px solid #d7e5de;border-radius:16px;"><tr><td style="padding:28px;">
<p style="margin:0 0 24px;font-size:24px;font-weight:700;color:#087f6d;">SathChalo</p>
<h1 style="margin:0 0 16px;font-size:24px;line-height:32px;">Confirm access in the app</h1>
<p style="margin:0 0 20px;font-size:16px;line-height:25px;">Email reauthentication codes are not supported in this academic beta. Return to SathChalo and sign in again, or contact your university reviewer for assistance.</p>
<p style="margin:20px 0 0;font-size:14px;line-height:22px;color:#435c50;">This message contains no authentication code or link. If you did not request this action, contact your reviewer.</p>
</td></tr></table></td></tr></table>
</body></html>
```
