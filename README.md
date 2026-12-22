# Blue Date

A members-only dating website for hardworking, verified blue collar singles and the people who value them. Mobile-first, installable on phones as a web app, with phone apps planned later.

**Stack:** Next.js (Vercel) · Supabase (auth, Postgres, realtime chat, storage) · Stripe (subscriptions, coin packs, creator payouts) · GitHub

## What's built

- Landing page with an interactive swipe demo, pricing page with limited-time launch pricing, safety, creator partner page, terms and privacy drafts
- Email link sign-in (no passwords)
- 4-step application: about you, photos, your work (men must work a trade and upload proof), values and prompts
- Membership review: profiles stay pending until an admin approves them
- Discover: swipe or tap to like, pass, super like (1 coin), undo (1 coin for free members), boost (3 coins); trade and schedule filters for Deluxe and VIP
- Full profiles with Direct Hello (2 coins), report and block
- **Viewed you:** faces blurred; 1 free reveal a day, then 1 coin each; Deluxe and VIP see everyone
- **Likes you:** blurred for free members, 1 coin to reveal
- Real-time chat. Mutual matches chat free. Members can choose availability in Account, filter Discover and suggest coffee in chat. Gifts cost 1 to 3 coins. Scam warnings for money and off-app contact requests
- Account: coin balance and history, boost, spotlight, incognito, billing portal
- Stripe Checkout for Deluxe ($14.99/mo or $59.99/6 mo), VIP ($29.99/mo) and coin packs (5/$2.99, 10/$4.99, 20/$8.99); monthly coin allowance for paid plans
- Creator revenue share: `/r/<code>` links, 20% of referred members' payments for 12 months, 30-day refund hold, creator dashboard, admin payout tracking
- ID + selfie check through Stripe Identity: members get the ID Verified badge automatically when it passes
- Admin: approve applications, verify trade proof, handle reports, add creators, mark payouts paid

All money and coin logic runs in Postgres functions (`supabase/migrations`), so members can't change their own tier, coins or status from the browser.

## Setup

1. **Supabase:** create a project, enable Cron and apply all migrations in order with `supabase db push`. Enable TOTP MFA. Set SUPPORT_EMAIL for visitors. In Auth settings, enable Email OTP and set the site URL.
2. **Stripe:** run `STRIPE_SECRET_KEY=sk_test_... node scripts/stripe-setup.mjs` and copy the printed price IDs. Add a webhook to `https://<your-domain>/api/stripe/webhook` for `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.paid`, `charge.refunded` and `identity.verification_session.verified`. Turn on Stripe Identity in your Stripe dashboard.
3. **Env:** copy `.env.example` to `.env.local` and fill it in. Add the same variables in Vercel.
4. **Run:** `npm install && npm run dev`.
5. **Admin access** — Set BLUE_DATE_OWNER_ID to the trusted owner's Supabase Auth user ID. This email-confirmed account can access /admin with its email sign-in link alone. All other approved admins, including profile-based owners, need an authenticator at /admin. For additional staff explicitly set staff_role to moderator, finance or support alongside is_admin.

## Not built yet

- Photo moderation API, push notifications

### Blue Date signup email

Apply the email migration before setting server variables. Set RESEND_API_KEY to a sending-only key, RESEND_FROM_EMAIL to onboarding@resend.dev and RESEND_TEST_RECIPIENT to the Resend account email. Set NEXT_PUBLIC_SITE_URL to the public HTTPS origin. Redeploy. For public signup, verify a dedicated domain, disable click tracking, replace the sender with an address on that domain and remove RESEND_TEST_RECIPIENT. Leave shared Supabase SMTP unchanged. With all three Resend variables unset the app uses Supabase delivery.
- Automatic creator payouts through Stripe Connect (tracked and marked paid by hand for now)
- The members' Lounge for VIP
- Phone apps (React Native / Expo on the same Supabase backend)
