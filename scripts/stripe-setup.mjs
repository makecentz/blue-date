// Creates Blue Date's products and prices in Stripe and prints the env lines.
// Usage: STRIPE_SECRET_KEY=sk_test_... node scripts/stripe-setup.mjs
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

const products = new Map();
for (const it of items) {
  let product = products.get(it.product);
  if (!product) {
    product = await stripe.products.create({ name: it.product });
    products.set(it.product, product);
  }
  const price = await stripe.prices.create({
    product: product.id,
    currency: "usd",
    unit_amount: it.amount,
    ...(it.recurring ? { recurring: it.recurring } : {}),
  });
  console.log(`${it.env}=${price.id}`);
}
