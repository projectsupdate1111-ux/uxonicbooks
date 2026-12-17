# UXONIC Books mobile

## Phone scanner for a computer bill

After applying the phone counter scanner and pairing status migrations to the Supabase project, open Instant Bill on the computer and choose **Connect phone scanner**. In the mobile app, select the same workspace, open Instant Bill, then scan the counter QR code or enter its six digit code. The computer shows **Phone connected** after pairing. Scan a product and it appears on the computer bill shortly after; the phone plays a short confirmation tone only after the scan is accepted. Tap **Scan next item** for another barcode. Repeated scans of the same product increase its quantity. Payment and printing stay on the computer. Disconnect from the computer when the counter is done, or complete the bill; the pairing also expires after four hours.

Expo Router, React Native and strict TypeScript companion for the existing UXONIC Supabase backend. Android and iOS share the same source.

## Start locally

From this directory, install dependencies with `npm ci`. If `.env` does not already exist, copy `.env.example` to `.env` and fill in the public Supabase URL and anon key. Keep an existing environment file intact. Restart Metro after changing environment values.

```powershell
npm start -- --port 8083
```

The start script uses LAN and the development client. Keep the phone and computer on the same network. A busy 8081 port is harmless; choose an available port such as 8083.

If Expo reports “Couldn't create a signed tunnel URL”, it is a tunnel authentication error. LAN does not require tunnel login. If a tunnel is necessary:

```powershell
npx expo login
npm run start:tunnel -- --port 8083
```

Razorpay requires a native development build; Expo Go is not sufficient for checkout. With Android Studio, an appropriate JDK and an authorized Android device/emulator:

```powershell
npm run android -- --port 8083
```

For iOS, use `npm run ios` on macOS with Xcode. For a browser preview, use `npm run web -- --port 8083`; native checkout is unavailable in the browser.

### Google sign-in redirect

Android can use native Google sign-in to avoid the development client's browser callback. Add the existing **Web application OAuth Client ID** (the one configured in Supabase Google provider) to `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` in `.env` and in the EAS `development` and `preview` environments. In Google Cloud Credentials, create an **Android OAuth client** with package name `com.uxonic.books` and the SHA-1 fingerprint of the EAS Android signing certificate. Keep the existing Web OAuth client and its Supabase callback URI. Rebuild and reinstall the Android APK after adding the native dependency; Metro reload alone cannot add a native module to an installed build. Then set `EXPO_PUBLIC_GOOGLE_NATIVE_ENABLED=true` in the environment used to start or build the app. Android uses `signInWithIdToken` only with this flag; iOS continues to use the browser OAuth flow until an iOS Google client and URL scheme are configured.

With the native flag unset or false, Android retains the browser OAuth flow below for existing builds.

The installed app sends `redirect_to=uxonicbooks://auth/callback` to Supabase. Check this without printing any keys:

```powershell
node scripts/check-google-redirect.cjs
```

In the **same Supabase project used by `.env`**, open **Authentication → URL Configuration → Redirect URLs** and add the exact URL `uxonicbooks://auth/callback`. Keep the existing website URLs and Site URL. This is a Supabase redirect allowlist setting, not a Google Cloud Authorized redirect URI. The Google Cloud Web OAuth client's Authorized redirect URI should remain `https://<your-supabase-project>.supabase.co/auth/v1/callback`.

For a development build, keep Metro running while testing; the custom scheme opens the installed app, but the development build still needs Metro for its JavaScript. Test in a standalone preview build to verify the same callback without Metro. If Google returns to the website login page, check the Supabase Redirect URLs entry and confirm that the installed build uses the `uxonicbooks` scheme.

## Implemented screens

- Core: email and Google authentication, password recovery, workspace selection/creation, permission-aware Home, Apps directory, quick actions, dark drawer, Profile, members, settings, notifications and account deletion.
- Subscription: active plans, monthly/yearly pricing in paise, plan details, native Razorpay checkout using the existing edge function, saved verification retry, manual payment contact and billing history.
- Support: ticket list, new tickets and paginated conversations.
- Billing: searchable/status-filtered invoices and quotations, draft editing, GST/discount preview, issue/void/accept/reject/convert actions, received payments, expenses and review, barcode POS, invoice PDF sharing.
- CRM: leads, contacts, companies, stage-filtered deals, tasks, search, editing, assignment controls, lead conversion and activity history.
- Inventory: products, barcode scanning/generation, stock by warehouse, adjustments/transfers/counts, movement history, suppliers, warehouse creation and purchase orders with partial receipts.
- HR: today and team summary, foreground GPS check-in/out, employee records, attendance history, leave balances/requests/decisions and payslip PDF sharing.
- Build setup: native identifiers `com.uxonic.books`, app/splash assets, permission descriptions and EAS development/preview/production profiles.

## Backend contracts

No server, schema, migration or edge function was added. Module `api.ts` hooks own data access; screens use typed hooks. `src/lib/database.types.ts` and `src/domain/` are derived from the existing web/shared code.

Business amounts are rupees; plan and subscription payment amounts are paise. Billing lines use `quantity`, `rate` and `discount_pct`. The checkout function sets the amount; the app sends only plan/cycle when creating an order. Pending payment proof is retained per user/workspace for verification retry.

Writes recheck workspace access. Renewal is permitted for an expired, read-only workspace when the user has `org.billing.manage`; normal business writes remain disabled. HR self-service requires a linked employee. Database RLS and RPC authorization remain authoritative.

## Validation

```powershell
npm run typecheck
npm run lint
npm test
npx expo install --check
npx expo export --platform all --output-dir dist
node scripts/build-smoke.mjs
npm run test:ui
```

Verified during implementation: strict TypeScript, ESLint, 24 regression tests, Expo dependency compatibility and Android/iOS/web bundle export. The local headless Chrome smoke suite uses fixture accounts, exercises module routes, sign-in/out, validation, dark theme, workspace switching and read-only controls. Screenshots are written to ignored `.smoke-artifacts`. It does not write to the live backend.

Bundle export is not an installed native build or store submission. Before release, verify native installation, actual camera/GPS permissions, OAuth redirects, real backend role/RLS behavior and Razorpay test-mode success/cancel/verification-retry on devices. Configure signing and your Expo project before EAS cloud builds. No live payment or store submission was performed.

EAS commands, when the Expo project and signing are configured:

```powershell
npx eas-cli build --platform android --profile development
npx eas-cli build --platform android --profile preview
npx eas-cli build --platform ios --profile production
```

English UI is provided with i18next and Tamil resource scaffolding; this is not a complete Tamil translation.

Expo references: [development builds](https://docs.expo.dev/develop/development-builds/use-development-builds/) and [development server connections](https://docs.expo.dev/troubleshooting/development-server-connection/).
