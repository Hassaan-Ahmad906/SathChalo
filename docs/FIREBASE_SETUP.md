# Firebase push setup on the free plan

Checked 11 December 2026. FCM delivery is not implemented or verified yet. The owner confirmed Spark/no billing and Cloud Messaging API V1 enabled. Android configuration matches `pk.edu.sathchalo.app`; the dedicated server JSON is locally present and passes six structural/project checks without printing values. The accidental `.json.json` extension was corrected within the ignored cache. The server credential has not yet been deployed. In-app notifications already work independently.

The private device-registration backend is now deployed in development and disabled until dispatch is ready. It stores only a hash of the installation proof, binds a token to one installation/account, supports atomic account transfer and allows revoked students to opt out. It exposes no token reads. Native SDK/token integration and actual delivery remain next.

The server-only HTTP v1 transport passes seven offline cases and Deno checks. Google's OAuth endpoint accepted the supplied credential in a local, fixed-endpoint authentication probe; zero notifications were sent. Repeat this private operator check with `npm.cmd run check:fcm-server` from the project root. It prints only fixed flags, verifies the Android/server project association, and never returns tokens or sends FCM messages. This does not prove message delivery or the final sending-role configuration.

## Select the existing Firebase project

1. Open [Firebase Console](https://console.firebase.google.com/) and select SathChalo.
2. Open the gear beside Project Overview, then **Project settings > General**. Note the project ID privately so you select the same project in Google Cloud.
3. Confirm the project uses **Spark** with no billing account or payment method. Do not upgrade to Blaze, start a paid trial or enable Cloud Functions. Cloud Messaging is a no-cost Firebase product; the dispatcher will run in the existing Supabase development project.
4. Open [Google Cloud Console](https://console.cloud.google.com/) using the project owner's Google account.
5. Click the project selector beside the Google Cloud logo and choose the same project ID from step 2.

## Create a dedicated sending account

1. Open the navigation menu, then **IAM & Admin > Service Accounts**.
2. Click **Create service account**.
3. Enter **Service account name:** `sathchalo-push`. Keep the generated service-account ID. Description is optional.
4. Click **Create and continue**.
5. Under **Grant this service account access to project**, click **Select a role**.
6. Search for and select **Firebase Cloud Messaging API Admin**. Verify the role ID is `roles/firebasecloudmessaging.admin`. Do not select Owner, Editor, Firebase Admin or the older similarly named notification-campaign role.
7. Click **Continue**.
8. Leave **Grant users access to this service account** empty, then click **Done**.

This is a backend identity for sending FCM messages. It is separate from the Android app configuration and student/reviewer accounts.

## Download and save its private JSON key

1. In the service-account list, click the email address of `sathchalo-push`.
2. Open **Keys > Add key > Create new key**.
3. Select **JSON**, then click **Create**. The browser downloads a private key file; do not copy its contents into chat.
4. Open Windows File Explorer. Paste this folder into the address bar:

   ```text
   C:\Users\User\Desktop\Sath Chalo HCI Project\.cache\supabase
   ```

5. Move the downloaded file into this folder and rename it exactly `fcm-service-account.json`.
6. In File Explorer, enable **View > Show > File name extensions**. Confirm the name does not end with `.json.json` or `.json.txt`.

The resulting private path is:

```text
C:\Users\User\Desktop\Sath Chalo HCI Project\.cache\supabase\fcm-service-account.json
```

Do not put this file in `.env`, `assets`, source code, a GitHub issue or an app bundle. `.cache/` and service-account JSON filenames are already ignored by Git. The agent will validate its structure/project association without printing values, and configure server-only Supabase secrets when implementing dispatch. No Firebase administrator credential belongs in the Android app.

## Enable the sending API

1. Return to **Firebase > Project settings > Cloud Messaging**.
2. Find **Firebase Cloud Messaging API (V1)**.
3. If it is disabled, use its **Manage API in Google Cloud Console** link. Some console layouts place this link in the section's three-dot menu.
4. Confirm the same project is selected and click **Enable** for **Firebase Cloud Messaging API**. Do not enable a legacy server-key API or create a billing account.
5. Return to Firebase and refresh the Cloud Messaging page to check its status.

If you cannot find the link, use **Google Cloud > APIs & Services > Library**, search for **Firebase Cloud Messaging API**, open it and click **Enable** for the selected project.

Reply in chat only: **Server JSON saved; Spark; V1 enabled.** Never attach the JSON or send any key/token. The app/native module, authenticated device registration, minimal private push payloads, dispatcher retries, account-switch cleanup and delivery tests remain implementation work after setup.

## If a step is blocked

- **No Create service account button:** check the selected Google account/project and ask the project owner to perform the step. Do not grant broad roles to bypass the restriction.
- **Role missing:** search the exact name **Firebase Cloud Messaging API Admin**, not only “Firebase Admin”.
- **No Keys tab or key creation blocked:** report the error text with private values removed. Do not disable an organization policy or replace the key with an Owner credential.
- **Billing requested:** stop that setup step and report the product/page name. Keep Spark and do not attach billing.
- **File location unclear:** enter the full folder path above directly in File Explorer; `.cache` is an ordinary local folder inside this workspace.

Sources: [Firebase pricing](https://firebase.google.com/pricing), [FCM server authentication](https://firebase.google.com/docs/cloud-messaging/send/v1-api), [Firebase product roles](https://firebase.google.com/docs/projects/iam/roles-predefined-product), [Google service-account key creation](https://cloud.google.com/iam/docs/keys-create-delete).
