# Blue Date

Blue Date is a responsive dating website for people in the trades and the people who value them. It uses Next.js on Vercel, Supabase Auth, Postgres, Realtime and Storage, Stripe test mode and optional Resend delivery. The beta runs from the beta branch.

## Member web beta

- The home, email sign-in, onboarding and review flow lead to a desktop sidebar and mobile navigation. The approved member area includes a night theme.
- Discover supports grid, list and swipe views. Find people by shared availability, location, activity or interests. Fit scores explain which answers match. Distances use approximate US city coordinates. Advanced filters and travel mode are for paid members. The beta loads up to 1,000 eligible profiles before applying local search filters.
- Members can bookmark profiles, save searches, write a note on a photo or prompt, vote in a poll, post an introduction, share a private album and see their recent history. The database withholds unrevealed likes and views.
- Mutual matches chat free. The inbox includes reactions, replies, voice notes, media controls, date invitations, pinning and archiving. Members can export plans to calendars, RSVP to local events and share a safety check-in manually. Blue Date does not monitor dates.
- Notification preferences include quiet hours. Members can hide contacts by exact email, block, report, reset media access and export a copy of their information.
- The local dating coach works without an external provider. Optional integrations are described below.
- Membership and coin purchases use Stripe Checkout. Deluxe includes 10 coins per month and VIP includes 25. Staff review trade proof and photos. Stripe Identity can verify identity. Creator earnings are tracked for manual payouts.
- Staff can use /admin, /admin/community and /admin/business for reviews, reports, events, rollout settings, homepage copy, analytics, verified receipts and coin grants. Staff roles control access.

## Setup

1. **Supabase:** create a project, enable Cron and apply all migrations in order with `supabase db push`. Enable TOTP MFA. Set SUPPORT_EMAIL for visitors. In Auth settings, enable Email OTP and set the site URL.
2. **Stripe:** run `STRIPE_SECRET_KEY=sk_test_... node scripts/stripe-setup.mjs` and copy the printed price IDs. Add a webhook to `https://<your-domain>/api/stripe/webhook` for `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.paid`, `charge.refunded` and `identity.verification_session.verified`. Turn on Stripe Identity in your Stripe dashboard.
3. **Env:** copy `.env.example` to `.env.local` and fill it in. Add the same variables in Vercel.
4. **Run:** `npm install && npm run dev`.
5. **Admin access** — Set BLUE_DATE_OWNER_ID to the trusted owner's Supabase Auth user ID. This email-confirmed account can access /admin with its email sign-in link alone. All other approved admins, including profile-based owners, need an authenticator at /admin. For additional staff explicitly set staff_role to moderator, finance or support alongside is_admin.

### Blue Date signup email

Apply the email migration before setting server variables. Set RESEND_API_KEY to a sending-only key, RESEND_FROM_EMAIL to onboarding@resend.dev and RESEND_TEST_RECIPIENT to the Resend account email. Set NEXT_PUBLIC_SITE_URL to the public HTTPS origin. Redeploy. For public signup, verify a dedicated domain, disable click tracking, replace the sender with an address on that domain and remove RESEND_TEST_RECIPIENT. Leave shared Supabase SMTP unchanged. With all three Resend variables unset the app uses Supabase delivery.

### Optional server integrations

Keep secrets server-side and scoped to the Blue Date deployment. Leave unused settings blank.

- Calls need BLUE_DATE_TURN_URL and BLUE_DATE_TURN_SECRET for a TURN relay supporting temporary REST credentials. They are available only between eligible conversation partners.
- AI text suggestions need OPENAI_API_KEY. A member must consent before sharing a draft. Paid API usage is subject to daily limits.
- Browser notifications while a tab is open require permission. For background delivery configure the three BLUE_DATE_VAPID variables and CRON_SECRET. Schedule a GET to /api/blue-date-push every few minutes with Authorization set to Bearer followed by a space and CRON_SECRET.
- For opt-in summaries configure Resend, set BLUE_DATE_DIGEST_ENABLED=true and schedule an hourly GET to /api/blue-date-digest with the same authorization header. Use a scheduler that can target the beta origin. Setting the secrets alone does not schedule either job.
- Keep the store and Blue Date separate. On a shared database check which migrations were already applied before pushing. SQL editor runs do not update CLI migration tracking. Never reset the shared database.

### Local verification

Use Node 24. Run npm ci, npm test, npm run lint and npm run build. The tests provision a disposable in-memory PostgreSQL database with mocked Supabase roles and apply the migrations in order. No accounts, outgoing mail, subscriptions or external database are used. Before a public launch, test two independent member sessions and Stripe webhooks in test mode and review the legal drafts and manual moderation process.
