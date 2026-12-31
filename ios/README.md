# Blue Date for iPhone

A small Swift app that runs the same Next.js beta as the web and [Android](../android/README.md) apps, so all [40 screens](../android/SCREENS.md) come from one codebase. It has no third-party packages and holds no private keys.

The app adds a launch screen, a retry screen when offline, Home Screen shortcuts (Messages, Likes, Plans), camera and microphone access, native confirmations, and a page that resizes above the keyboard. Stripe pages open inside the app under a bar that names the site. Other links open in a Safari sheet.

## iPhone features

- **Lock:** optional Face ID, Touch ID or passcode lock. While it is on, the app switcher hides the app's content.
- **Date check-in:** a local notification asks if the member is OK at a time they choose, and again 15 minutes later. They can share the plan or call 911. Nothing is sent to anyone automatically.
- **Calendar:** a date plan opens in the iPhone calendar editor.
- **Siri and Shortcuts:** open a section or set a check-in.
- **Haptics** on likes and matches.

The lock and check-in are under Settings > iPhone features. To open that screen without signing in, set `BLUE_DATE_SCREEN=features` in the scheme (Debug only).

The website shows these controls only inside the app, so the hosted site must include `src/lib/iphone.ts` for them to appear.

## Run in the simulator

You need a Mac with Xcode 26 or later. No Apple account is needed.

1. Open `BlueDate.xcodeproj`, choose an iPhone simulator and press Run. It opens the hosted beta.
2. Sign in with the **code** in the email. The email's link signs in Safari, not the app.

To preview local changes, run `npm run dev -- --port 3100` from the repository root. Then in Xcode choose Product > Scheme > Edit Scheme > Run > Arguments and tick `BLUE_DATE_URL`. Debug builds only.

## Run on your iPhone

In the BlueDate target's Signing & Capabilities tab, pick your team. A free Apple Account works for your own phone, but the app expires after 7 days and must be installed again. If Xcode says the bundle ID is taken, change it.

## Test

To run all nine UI tests on a Mac, start a clean copy of the sample site on port 3100. From the repository root, run these commands in a separate terminal. They use the latest commit and leave the real app directory and local environment files alone.

```sh
(
  set -e
  sample=$(mktemp -d)
  git archive HEAD src public ios/Fixtures package.json package-lock.json tsconfig.json next.config.ts | tar -x -C "$sample"
  cd "$sample"
  mkdir src/app/ios-test
  cp ios/Fixtures/page.tsx.template src/app/ios-test/page.tsx
  cp ios/Fixtures/Practice.tsx.template src/app/ios-test/Practice.tsx
  export CI=true NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321 NEXT_PUBLIC_SUPABASE_ANON_KEY=test
  npm ci
  npm run build
  npm start -- --hostname localhost --port 3100
)
```

Choose **Product > Test** in Xcode. Stop the temporary server with Control-C when finished. The dashboard and swipe scenarios require the two files above. The route uses fictional members and only opens with the sample settings.

Pull requests that change `ios/` build the app, run the tests and attach the simulator build and screenshots to GitHub Actions. The sign-in and membership tests stop before email delivery or payment. The conversation and date in the tour are simulated.

## Not in this version

These need a paid Apple Developer Program membership:

- **TestFlight and the App Store.**
- **Notifications.** The site's web push doesn't work inside an iPhone app. It needs Apple push notifications and a sender on the server.
- **Email links that open the app.** Needs the Associated Domains capability and an `apple-app-site-association` file with the Apple team ID.

Before an App Store submission, check the current [review guidelines](https://developer.apple.com/app-store/review/guidelines/):

- **3.1.1:** memberships and coins must be sold with in-app purchase. The guideline exempts links and calls to action on the US storefront. Stripe checkout inside this app is for testing.
- **4.2:** the app must go beyond a repackaged website.
- **4.3(b):** new dating apps must offer something meaningfully different.
- **5.1.1(v):** members must be able to delete their account in the app. Settings > Delete my account does this. Banned or reported members go to staff review first.
