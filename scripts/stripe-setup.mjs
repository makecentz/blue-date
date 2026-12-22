// Creates Blue Date's products, prices and (optionally) the webhook in Stripe,
// and prints the env lines.
// Usage: STRIPE_SECRET_KEY=sk_... node scripts/stripe-setup.mjs [--webhook https://your-site/api/stripe/webhook]
import Stripe from "stripe";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

const items = [
  { env: "STRIPE_PRICE_DELUXE_MONTHLY", product: "Blue Date Deluxe", amount: 1499, recurring: { interval: "month" } },
  { env: "STRIPE_PRICE_DELUXE_6MO", product: "Blue Date Deluxe", amount: 5999, recurring: { interval: "month", interval_count: 6 } },
  { env: "STRIPE_PRICE_VIP_MONTHLY", product: "Blue Date VIP", amount: 2999, recurring: { interval: "month" } },
  { env: "STRIPE_PRICE_COINS_5", product: "5 Blue Date coins", amount: 299 },
  { env: "STRIPE_PRICE_COINS_10", product: "10 Blue Date coins", amount: 499 },
  { env: "STRIPE_PRICE_COINS_20", product: "20 Blue Date coins", amount: 899 },
];

const WEBHOOK_EVENTS = [
  "checkout.session.completed",
  "checkout.session.async_payment_succeeded",
  "customer.subscription.created",
  "customer.subscription.updated",
  "customer.subscription.deleted",
  "invoice.paid",
  "identity.verification_session.verified",
  "charge.refunded",
];

// Reuse prices from an earlier run (tagged with lookup keys) so re-running is safe.
const products = new Map();
for (const it of items) {
  const lookupKey = `bluedate_${it.env.toLowerCase()}`;
  const existing = await stripe.prices.list({ lookup_keys: [lookupKey], active: true, limit: 1 });
  if (existing.data[0]) {
    console.log(`${it.env}=${existing.data[0].id}`);
    continue;
  }
  let product = products.get(it.product);
  if (!product) {
    const found = await stripe.products.search({ query: `name:'${it.product}' AND active:'true'` });
    product = found.data[0] ?? (await stripe.products.create({ name: it.product }));
    products.set(it.product, product);
  }
  const price = await stripe.prices.create({
    product: product.id,
    currency: "usd",
    unit_amount: it.amount,
    lookup_key: lookupKey,
    ...(it.recurring ? { recurring: it.recurring } : {}),
  });
  console.log(`${it.env}=${price.id}`);
}

const i = process.argv.indexOf("--webhook");
if (i > -1 && process.argv[i + 1]) {
  const url = process.argv[i + 1];
  const hooks = await stripe.webhookEndpoints.list({ limit: 100 });
  for (const h of hooks.data.filter((h) => h.url === url)) await stripe.webhookEndpoints.del(h.id);
  const hook = await stripe.webhookEndpoints.create({ url, enabled_events: WEBHOOK_EVENTS });
  console.log(`STRIPE_WEBHOOK_SECRET=${hook.secret}`);
}
