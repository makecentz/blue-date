# Blue Date for Android

The installable beta uses [Android Browser Helper](https://github.com/GoogleChrome/android-browser-helper) and a [Trusted Web Activity](https://developer.chrome.com/docs/android/trusted-web-activity) to run the same Next.js app as the web beta. It opens Discover or a verified link. Members use the existing profiles, matches, schedules, messages, settings, moderation and billing flows. Staff access remains server-controlled. The installed site requires a connection. The offline screen stores no member content and retries Discover.

## Install and test

1. Use an Android 8+ test phone with an up-to-date compatible browser such as Chrome. Install the signed APK directly or run `adb install -r app/build/outputs/apk/release/app-release.apk` from this directory for a single connected test device.
2. Open Blue Date Beta and sign in. Use the one-time code in the app if your mail reader opens a different browser. Use one method per email. Approvals and verification still apply. Keep Stripe in test mode and use only simulated verification data.
3. Long press the app icon to open Messages, Likes or Plans. Try short and tall screens, both orientations, the soft keyboard, a media upload and resuming a conversation. Test foreground alerts and opt-in background notifications separately in Settings.
4. With Android 12+ check `adb shell pm get-app-links app.bluedate.beta`. The beta host should be verified. A browser bar is expected on other origins like Stripe, an unsupported browser, an unverified install or a debug build.

The browser manages site storage, session cookies, media and camera permissions. Sign out before sharing a device. Removing the app may leave the browser session intact. The app does not ship any Stripe, Supabase, Resend or VAPID private keys. Push requires user permission. Paid AI and call relay features follow the web deployment configuration.

## Build

Open this directory in Android Studio or set `JAVA_HOME` to its JBR and `ANDROID_HOME` to the SDK with API 36 and build tools 36 installed. Run `./gradlew :app:assembleDebug` or use `gradlew.bat` on Windows. The debug package has a separate ID. Its certificate is deliberately absent from the website association.

For an update, increment versionCode and versionName. Run `./gradlew :app:assembleRelease :app:lintRelease`. On the signing machine the Gradle project reads `~/.android/blue-date-beta/beta.p12` and `~/.android/blue-date-beta/signing.properties` (password property, same key and store password, alias blue-date-beta). Keep both private and back them up securely. Without them this build produces an unsigned APK. Verify with `apksigner verify --print-certs` and compare the certificate SHA-256 with the [hosted association](https://blue-date-git-beta-ecomexperts.vercel.app/.well-known/assetlinks.json) before distributing. Never commit the key or upload the password.

Run `npm test` at the repository root for route, email and private offline/notification tests. The Android manifest, strings, shortcuts, public/.well-known/assetlinks.json and tests/android.test.mjs must agree on the beta origin and package. The APK is a sideloaded test build. A Play version needs a release identity, Play signing association, a [Play-compliant payment flow](https://support.google.com/googleplay/android-developer/answer/9858738) and a store policy review before publication.

## Live emulator preview

For the screen index see [SCREENS.md](SCREENS.md). Keep the Android emulator running while editing.

1. Start the web development server at the repository root with `npm run dev -- --hostname 127.0.0.1 --port 3100`. Configure the public Supabase variables locally.
2. Connect the emulator with `adb reverse tcp:3100 tcp:3100`.
3. Open the android directory in Android Studio, select debug and run the app. Blue Date Live loads /home in a separate WebView. The signed beta uses the deployed site.
4. With local email delivery disabled, request an unused test code from the hosted beta for the same Supabase project. Choose **Use a Blue Date Beta email code** in Blue Date Live. Keep the email link unopened until the code is used.
5. Local changes appear through Fast Refresh. The Android system picker grants access only to files selected by the user. Uploads, identity and billing still require the hosted server configuration.
