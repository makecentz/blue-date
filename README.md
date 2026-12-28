# Blue Date

Blue Date is a responsive dating website for people in the trades and the people who value them. It uses Next.js on Vercel, Supabase Auth, Postgres, Realtime and Storage, Stripe test mode and optional Resend delivery. The beta runs from the beta branch.

## Member web beta

- The home, email sign-in, onboarding and review flow lead to a desktop sidebar and mobile navigation. The approved member area includes a night theme.
- Discover supports grid, list and swipe views. Find people by shared availability, location, activity or interests. Fit scores explain which answers match. Distances use approximate US city coordinates. Advanced filters and travel mode are for paid members. The beta loads up to 1,000 eligible profiles before applying local search filters.
- Members can bookmark profiles, save searches, write a note on a photo or prompt, vote in a poll, post an introduction, share a private album and see their recent history. The database withholds unrevealed likes and views.
- Chat needs an active Deluxe or VIP membership on both sides of a match. Without one, the conversation shows who needs to upgrade and stays readable. This covers messages, media, reactions, gifts, calls and new date invitations. A Direct Hello sends one message for coins. `can_chat` in the database enforces the rule. The inbox includes reactions, replies, voice notes, media controls, date invitations, pinning and archiving. Members can export plans to calendars, RSVP to local events and share a safety check-in manually. Blue Date does not monitor dates.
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

### App store review sign-in

Google Play reviewers need a reusable login that does not depend on an emailed code. This is off by default. To turn it on, create a test member, approve it, give it VIP and match it with another paid test member. Then set these in Vercel for the intended deployment and redeploy:

- BLUE_DATE_REVIEWER_ID: the member's Supabase Auth user ID
- BLUE_DATE_REVIEWER_EMAIL: the same member's email address
- BLUE_DATE_REVIEWER_PASSWORD: at least 24 random characters without spaces

The reviewer enters that email on the normal sign-in page and gets a password field. Sign-in is refused if the account is missing, not approved or has staff access. Remove any of the three settings and redeploy to turn it off. That stops new sign-ins but does not end a session that is already open. Give the details to reviewers only through the store console.

### Optional server integrations

Keep secrets server-side and scoped to the Blue Date deployment. Leave unused settings blank.

- For voice and video set BLUE_DATE_TURN_URL and BLUE_DATE_TURN_SECRET for coturn REST, or set BLUE_DATE_TURN_KEY_ID and BLUE_DATE_TURN_KEY_API_TOKEN for Cloudflare Realtime TURN. Use a TURN key credential, never an account token. Leave both providers empty to disable calling. Only conversation partners can request short-lived credentials.
- Local dating tools work offline from external AI services. Optional text suggestions need OPENAI_API_KEY and BLUE_DATE_COACH_DAILY_REQUESTS from 1 to 180. The default is off. BLUE_DATE_COACH_MODEL defaults to gpt-4.1-nano. Photo screening needs OPENAI_API_KEY and BLUE_DATE_PHOTO_SCREENING=openai. Each action needs member consent. Staff review is required even when screening runs. Owners can pause the external integrations.
- Browser alerts require device permission. For opt-in background delivery set CRON_SECRET to at least 32 random printable characters and use a matching VAPID key pair generated by web-push plus a mailto subject. For opt-in summaries also set BLUE_DATE_DIGEST_ENABLED=true, RESEND_API_KEY, RESEND_FROM_EMAIL and an HTTPS NEXT_PUBLIC_SITE_URL.
- vercel.json declares the blue-date-push and blue-date-digest GET schedules, every 15 minutes and hourly respectively. Enable them on the intended Preview branch after deployment. Vercel attaches CRON_SECRET as a bearer token. Check execution history and response status after rotating credentials. New Preview schedules start inactive. The optional scripts/blue-date-scheduler.sql is an alternative for deployments without Vercel Schedules. Never enable both schedulers.
- Keep the store and Blue Date separate. On a shared database check which migrations were already applied before pushing. SQL editor runs do not update CLI migration tracking. Never reset the shared database.

### Security

- `20261225000000_security.sql` removes the default write access Supabase gives to new tables and views, limits uploads by type and size, and slows down spam. After adding a table or view, revoke everything from anon and authenticated, then grant only what the app needs. `tests/security.test.mjs` fails if a view is writable or a table has no row security.
- `next.config.ts` sets the browser security headers. Add a new outside service there or the browser will block it.
- Browser code is always visible through developer tools. Keep secrets, prices, permissions and membership checks in server code or the database.
- List a protection on /security or in the footer only if the app really has it.

### Local verification

Use Node 24. Run npm ci, npm test, npm run lint and npm run build. The tests provision a disposable in-memory PostgreSQL database with mocked Supabase roles and apply the migrations in order. No accounts, outgoing mail, subscriptions or external database are used. Before a public launch, test two independent member sessions and Stripe webhooks in test mode and review the legal drafts and manual moderation process.
