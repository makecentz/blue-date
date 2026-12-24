# Blue Date for Android

The installable beta uses [Android Browser Helper](https://github.com/GoogleChrome/android-browser-helper) and a [Trusted Web Activity](https://developer.chrome.com/docs/android/trusted-web-activity) to run the same Next.js app as the web beta. It opens Discover or a verified link. Members use the existing profiles, matches, schedules, messages, settings, moderation and billing flows. Staff access remains server-controlled. The installed site requires a connection. The offline screen stores no member content and retries Discover.

## Install and test

1. Use an Android 8+ test phone with an up-to-date compatible browser such as Chrome. Install the signed APK directly or run `adb install -r app/build/outputs/apk/release/app-release.apk` from this directory for a single connected test device.
2. Open Blue Date Beta and sign in. Use the one-time code in the app if your mail reader opens a different browser. Use one method per email. Approvals and verification still apply. Keep Stripe in test mode and use only simulated verification data.
3. Long press the app icon to open Messages, Likes or Plans. Try short and tall screens, both orientations, the soft keyboard, a media upload and resuming a conversation. Test foreground alerts and opt-in background notifications separately in Settings.
4. With Android 12+ check `adb shell pm get-app-links com.ecomex.bluedate`. The beta host should be verified. A browser bar is expected on other origins like Stripe, an unsupported browser or an unverified install.

The browser manages site storage, session cookies, media and camera permissions. Sign out before sharing a device. Removing the app may leave the browser session intact. The app does not ship any Stripe, Supabase, Resend or VAPID private keys. Push requires user permission. Paid AI and call relay features follow the web deployment configuration.

## Live preview in Android Studio

1. Start the emulator. From the repository root, run `npm run dev -- --hostname 127.0.0.1 --port 3100` with the local web environment configured.
2. Run `adb reverse tcp:3100 tcp:3100` to connect the emulator to the development server. Repeat after reconnecting the emulator.
3. Open the `android` directory in Android Studio, select the `debug` build variant, and run `app`. **Blue Date Live** opens `http://127.0.0.1:3100/home`. Sign in with a test account in this window. Its WebView has separate storage from Chrome and Blue Date Beta.
4. If local email delivery is unconfigured, request a code for your test address on the [hosted beta](https://blue-date-git-beta-ecomexperts.vercel.app/login) using the same Supabase project. In Blue Date Live, enter that address and choose **Use a Blue Date Beta email code**. Enter the unused eight-digit code here and leave the link unopened. This development-only option verifies the code with Supabase and requires no local admin or email provider keys.
5. Save React and CSS changes to preview them through Next.js Fast Refresh. Some edits reload the page. Run the app again for native Android changes. The preview uses the configured database, so messages and profile changes persist across both apps.

This debug build is for visual testing. Use the signed Blue Date Beta build for verified links, browser permissions, notifications and checkout. To disconnect the preview, stop the development server and run `adb reverse --remove tcp:3100`.

## Build

Open this directory in Android Studio or set `JAVA_HOME` to its JBR and `ANDROID_HOME` to the SDK with API 36 and build tools 36 installed. Run `./gradlew :app:assembleDebug` or use `gradlew.bat` on Windows. The debug package has a separate ID. Its certificate is deliberately absent from the website association.

For an update, increment versionCode and versionName. Run `./gradlew :app:assembleRelease :app:lintRelease`. On the signing machine the Gradle project reads `~/.android/blue-date-beta/beta.p12` and `~/.android/blue-date-beta/signing.properties` (password property, same key and store password, alias blue-date-beta). Keep both private and back them up securely. Without them this build produces an unsigned APK. Verify with `apksigner verify --print-certs` and compare the certificate SHA-256 with the [hosted association](https://blue-date-git-beta-ecomexperts.vercel.app/.well-known/assetlinks.json) before distributing. Never commit the key or upload the password.

For Google Play, run `./gradlew :app:bundleRelease` and upload `app/build/outputs/bundle/release/app-release.aab`. The Play package is `com.ecomex.bluedate` and cannot change after the first upload. The key above is the Play upload key. Google signs what testers install, so add every SHA-256 certificate fingerprint shown on the Play app signing page to the `com.ecomex.bluedate` entry in public/.well-known/assetlinks.json, or the app opens with a browser bar. The `app.bluedate.beta` entry serves earlier sideloaded installs.

Run `npm test` at the repository root for route, email and private offline/notification tests. The Android manifest, strings, shortcuts, public/.well-known/assetlinks.json and tests/android.test.mjs must agree on the beta origin and package. A public Play release needs a [Play-compliant payment flow](https://support.google.com/googleplay/android-developer/answer/9858738) and a store policy review before publication.

## Google Play purchases

Inside the Android app, memberships and coins are sold only through Google Play. The website keeps Stripe. The site recognizes the app from the page that opened it, and never shows a Stripe button there. Purchases stay off until the server settings below exist. Until then the app says that purchases aren't available yet.

1. Apply `supabase/migrations/20261224000100_google_play.sql`.
2. In Play Console, set up a payments profile, then create subscriptions `deluxe_monthly`, `deluxe_6mo` and `vip_monthly`, each with one auto-renewing base plan, and one-time products `coins_5`, `coins_10` and `coins_20`. Use the prices in `src/lib/plans.ts`.
3. In Google Cloud, turn on the Google Play Android Developer API and create a service account. Invite it in Play Console with permission to view financial data and to manage orders and subscriptions. Put its JSON key in `BLUE_DATE_PLAY_SERVICE_ACCOUNT` on the server only.
4. Create a Pub/Sub topic that `google-play-developer-notifications@system.gserviceaccount.com` can publish to. Add a push subscription to `https://<site>/api/google-play` with authentication on and that same URL as the audience. Put the push service account's email in `BLUE_DATE_PLAY_PUSH_EMAIL`. `NEXT_PUBLIC_SITE_URL` must match the site. Choose the topic in Play Console under Monetization setup, and include voided purchases.
5. Upload a build with versionCode 5 or later, add license testers, and test a purchase, renewal, cancellation and refund before a public release.

The server looks up every purchase with Google, records it against one member, then acknowledges it. Google refunds purchases that aren't acknowledged within three days. Test purchases pay no creator commission. Partial refunds need a manual coin adjustment. Deleting a Blue Date account does not cancel a Google Play membership.
