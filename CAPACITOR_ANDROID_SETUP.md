# Capacitor Android & Firebase Push Notifications Setup Guide

Everything in `client/` and `server/` is already wired for Firebase Cloud Messaging (FCM) using `@capacitor/push-notifications` and `firebase-admin`. Follow these minimal steps locally after downloading the source code to generate your Android APK with working real-time Admin push notifications.

---

## Step 1: Firebase Console Setup

1. Open [Firebase Console](https://console.firebase.google.com/) and create or select your project.
2. **Add Android App**:
   - Click **Add App → Android**.
   - Package name: **`com.commissiontracker.app`** (must match `appId` in `client/capacitor.config.json`).
   - Download **`google-services.json`**.
3. **Generate Backend Service Account Key** (NEVER put this file in `client/`):
   - Go to **Project Settings → Service Accounts → Generate new private key**.
   - Copy `project_id`, `client_email`, and `private_key` into `server/.env`:
     ```env
     FIREBASE_PROJECT_ID="your-project-id"
     FIREBASE_CLIENT_EMAIL="firebase-adminsdk-xxxx@your-project-id.iam.gserviceaccount.com"
     FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
     ```
     *(Or paste the entire JSON on one line in `FIREBASE_SERVICE_ACCOUNT_JSON`.)*

---

## Step 2: Deploy / Start Backend (`server/`)

```bash
cd server
npm install
cp .env.example .env
# Fill in MONGODB_URI, JWT_SECRET, FIREBASE_*, and CORS_ORIGIN
npm start
```

> Make sure `CORS_ORIGIN` includes `https://localhost,http://localhost,capacitor://localhost` (or leave `CORS_ORIGIN` empty to reflect origins automatically) so the Android WebView can call your API.

---

## Step 3: Build Android APK with Capacitor (`client/`)

1. Configure your deployed backend URL in `client/.env`:
   ```env
   VITE_API_URL="https://your-backend-domain.com/api"
   ```
2. Install dependencies, build React, and add Android platform:
   ```bash
   cd client
   npm install
   npm run build
   npx cap add android
   ```
3. Copy your downloaded **`google-services.json`** into:
   ```text
   client/android/app/google-services.json
   ```
4. Verify **`client/android/app/src/main/AndroidManifest.xml`** includes Android 13+ notification permission and default FCM channel metadata:
   ```xml
   <uses-permission android:name="android.permission.INTERNET" />
   <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />

   <application ...>
     <meta-data
       android:name="com.google.firebase.messaging.default_notification_channel_id"
       android:value="admin_entries" />
   </application>
   ```
5. Sync plugins and open Android Studio to build the APK:
   ```bash
   npx cap sync android
   npx cap open android
   ```
   In Android Studio: **Build → Build Bundle(s) / APK(s) → Build APK(s)**.

---

## How Admin Push Notifications Work Automatically

- **Admin Login / App Launch**: Requests Android 13+ notification permission, creates the `admin_entries` high-priority notification channel, fetches the FCM token, and registers it via `POST /api/admin/devices/register`.
- **Employee Submits Entry**: Once saved in MongoDB, the backend sends a high-priority FCM push exclusively to registered active Admin devices:
  - **Title**: `New Entry Added`
  - **Body**: `[Employee Name] has submitted a new entry for [Product/Order Name].`
- **Tap Notification (Foreground / Background / Closed App)**: Opens `/admin/entries/:entryId` directly to the new entry's details screen.
- **Logout / Account Switch**: Unregisters the device token via `POST /api/auth/devices/unregister` so another user logging into the same phone will never receive Admin notifications.
- **Invalid/Expired Tokens**: Automatically deleted from MongoDB whenever Firebase reports an unregistered or invalid token.
