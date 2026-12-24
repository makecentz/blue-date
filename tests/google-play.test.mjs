import assert from "node:assert/strict";
import fs from "node:fs";
import { test } from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { COIN_PACKS, MONTHLY_PLAN_COINS, PLANS } from "../src/lib/plans.ts";
import {
  PLAY_PACKAGE,
  PlayGone,
  handlePlayNotification,
  syncPlayCoins,
  syncPlaySubscription,
  validPlayToken,
} from "../src/lib/play.ts";

const one = "00000000-0000-0000-0000-000000000001";
const two = "00000000-0000-0000-0000-000000000002";
const later = (days = 30) => new Date(Date.now() + days * 86400000).toISOString();

/** The few Supabase calls the purchase code makes, run against the real migrations. */
function client(pg) {
  const wrap = (run) => {
    const query = {
      where: [],
      eq(column, value) {
        query.where.push([column, value]);
        return query;
      },
      limit: () => query,
      maybeSingle: () => ((query.single = true), query),
      throwOnError: async () => {
        const { rows } = await run(query.where);
        return { data: query.single ? (rows[0] ?? null) : rows };
      },
    };
    return query;
  };
  return {
    from: (table) => ({
      select: (columns) =>
        wrap((where) =>
          pg.query(
            `select ${columns} from public.${table} where ` + where.map(([c], i) => `${c}=$${i + 1}`).join(" and "),
            where.map(([, v]) => v),
          ),
        ),
    }),
    rpc: (name, args) =>
      wrap(() =>
        pg.query(
          `select public.${name}(${Object.keys(args).map((key, i) => `${key} => $${i + 1}`)})`,
          Object.values(args),
        ),
      ),
  };
}

async function setup(t) {
  const pg = new PGlite();
  t.after(() => pg.close());
  await pg.exec(`create role authenticated;create role anon;create role service_role bypassrls;
create schema auth;create table auth.users(id uuid primary key,email text);
create function auth.uid() returns uuid language sql as $$select '${one}'::uuid$$;
grant usage on schema auth to authenticated,service_role;
create schema storage;create table storage.objects(name text,bucket_id text);create table storage.buckets(id text,name text,public boolean);
create function storage.foldername(text) returns text[] language sql as $$select array[$1]$$;
create publication supabase_realtime;`);
  for (const file of fs.readdirSync("supabase/migrations").filter((f) => f.endsWith(".sql")).sort())
    await pg.exec(
      fs.readFileSync("supabase/migrations/" + file, "utf8").replace(/^create extension.*|^select cron.schedule.*/gim, ""),
    );
  // Supabase gives its server role access to every table by default.
  await pg.exec(`grant select,insert,update,delete on all tables in schema public to service_role;
grant usage on all sequences in schema public to service_role;
insert into auth.users values('${one}','one@example.invalid'),('${two}','two@example.invalid');
insert into profiles(id,display_name,birthdate,gender,interested_in,city,state,status)
select id,'Test','1990-01-01','woman',array['woman'],'Dallas','TX','approved' from auth.users;
set role service_role;`);
  const purchases = {};
  const calls = [];
  const shares = [];
  const ctx = {
    db: client(pg),
    google: async (path, method = "GET") => {
      if (method === "POST") return void calls.push(path);
      const found = purchases[path];
      if (!found) throw new PlayGone();
      return structuredClone(found);
    },
    stripeTier: async () => null,
    commission: async (...args) => void shares.push(args),
    plans: PLANS,
    packs: COIN_PACKS,
    planCoins: MONTHLY_PLAN_COINS,
  };
  const member = async (id) => (await pg.query("select tier,coins from profiles where id=$1", [id])).rows[0];
  const subscribe = (token, product, order, extra = {}) =>
    (purchases["subscriptionsv2/tokens/" + token] = {
      subscriptionState: "SUBSCRIPTION_STATE_ACTIVE",
      acknowledgementState: "ACKNOWLEDGEMENT_STATE_PENDING",
      lineItems: [{ productId: product, expiryTime: later(), latestSuccessfulOrderId: order }],
      ...extra,
    });
  const notify = (note) => handlePlayNotification(ctx, { packageName: PLAY_PACKAGE, ...note });
  return { pg, ctx, purchases, calls, shares, member, subscribe, notify };
}

test("a Google Play membership is granted once, renews, and ends", async (t) => {
  const { ctx, calls, shares, member, subscribe, notify, purchases } = await setup(t);
  const token = "membership-token-1";
  const changed = { subscriptionNotification: { purchaseToken: token } };
  subscribe(token, "deluxe_monthly", "GPA.1");

  await notify(changed);
  assert.deepEqual(await member(one), { tier: "free", coins: 0 }, "nobody has claimed it yet");
  assert.equal(calls.length, 0);

  assert.equal(await syncPlaySubscription(ctx, token, one), "done");
  assert.equal(await syncPlaySubscription(ctx, token, one), "done");
  assert.deepEqual(await member(one), { tier: "deluxe", coins: 10 });
  assert.equal(calls[0], `subscriptions/deluxe_monthly/tokens/${token}:acknowledge`);
  assert.deepEqual(shares[0], [one, "play:GPA.1", "subscription", 1499]);

  assert.equal(await syncPlaySubscription(ctx, token, two), "other-account");
  assert.deepEqual(await member(two), { tier: "free", coins: 0 });

  subscribe(token, "deluxe_monthly", "GPA.1..0");
  await notify(changed);
  assert.deepEqual(await member(one), { tier: "deluxe", coins: 20 }, "a renewal adds that month's coins");

  subscribe(token, "deluxe_monthly", "GPA.1..0", { subscriptionState: "SUBSCRIPTION_STATE_CANCELED" });
  await notify(changed);
  assert.equal((await member(one)).tier, "deluxe", "canceling keeps the paid time");

  delete purchases["subscriptionsv2/tokens/" + token];
  await notify(changed);
  assert.deepEqual(await member(one), { tier: "free", coins: 20 });
});

test("pending, on-hold and expired memberships give nothing", async (t) => {
  const { ctx, calls, member, subscribe } = await setup(t);
  for (const state of ["PENDING", "ON_HOLD", "PAUSED", "EXPIRED"]) {
    subscribe("token-" + state, "vip_monthly", "GPA." + state, { subscriptionState: "SUBSCRIPTION_STATE_" + state });
    const result = await syncPlaySubscription(ctx, "token-" + state, one);
    assert.equal(result, state === "PENDING" ? "pending" : "ignored");
  }
  assert.deepEqual(await member(one), { tier: "free", coins: 0 });
  assert.equal(calls.length, 0);
});

test("a restarted membership follows its first purchase, and Stripe access survives Google Play ending", async (t) => {
  const { ctx, member, subscribe, notify } = await setup(t);
  subscribe("first-token-1", "deluxe_monthly", "GPA.1");
  await syncPlaySubscription(ctx, "first-token-1", one);
  subscribe("second-token-2", "vip_monthly", "GPA.2", { linkedPurchaseToken: "first-token-1" });
  await notify({ subscriptionNotification: { purchaseToken: "second-token-2" } });
  assert.deepEqual(await member(one), { tier: "vip", coins: 35 });
  assert.equal(await syncPlaySubscription(ctx, "second-token-2", two), "other-account");

  ctx.stripeTier = async () => "deluxe";
  subscribe("second-token-2", "vip_monthly", "GPA.2", { subscriptionState: "SUBSCRIPTION_STATE_EXPIRED" });
  await notify({ subscriptionNotification: { purchaseToken: "second-token-2" } });
  assert.equal((await member(one)).tier, "deluxe");
});

test("six months of Deluxe spreads its coins, and a full refund stops them", async (t) => {
  const { pg, ctx, member, subscribe, notify } = await setup(t);
  subscribe("half-year-token", "deluxe_6mo", "GPA.6", {
    lineItems: [{ productId: "deluxe_6mo", expiryTime: later(182), latestSuccessfulOrderId: "GPA.6" }],
  });
  await syncPlaySubscription(ctx, "half-year-token", one);
  const waiting = async () => (await pg.query("select count(*)::int n from allowances where not granted")).rows[0].n;
  assert.equal((await member(one)).coins, 10);
  assert.equal(await waiting(), 5);

  subscribe("half-year-token", "deluxe_6mo", "GPA.6", { subscriptionState: "SUBSCRIPTION_STATE_EXPIRED" });
  await notify({
    voidedPurchaseNotification: { purchaseToken: "half-year-token", orderId: "GPA.6", productType: 1, refundType: 1 },
  });
  assert.deepEqual(await member(one), { tier: "free", coins: 0 });
  assert.equal(await waiting(), 0);
});

test("coin packs are added once, used up, and taken back after a refund", async (t) => {
  const { ctx, purchases, calls, shares, member, notify } = await setup(t);
  const path = "products/coins_10/tokens/coin-token-01";
  purchases[path] = { purchaseState: 2, consumptionState: 0, orderId: "GPA.10" };
  assert.equal(await syncPlayCoins(ctx, "coins_10", "coin-token-01", one), "pending");
  assert.equal((await member(one)).coins, 0);

  purchases[path].purchaseState = 0;
  assert.equal(await syncPlayCoins(ctx, "coins_10", "coin-token-01", one), "done");
  assert.equal(await syncPlayCoins(ctx, "coins_10", "coin-token-01", one), "done");
  assert.equal(await syncPlayCoins(ctx, "coins_10", "coin-token-01", two), "other-account");
  assert.equal((await member(one)).coins, 10);
  assert.equal((await member(two)).coins, 0);
  assert.equal(calls[0], path + ":consume");
  assert.deepEqual(shares[0], [one, "play:GPA.10", "coins", 499]);

  const refund = { voidedPurchaseNotification: { purchaseToken: "coin-token-01", orderId: "GPA.10", productType: 2, refundType: 1 } };
  await notify({ ...refund, packageName: "com.example.other" });
  assert.equal((await member(one)).coins, 10);
  await notify(refund);
  await notify(refund);
  assert.equal((await member(one)).coins, 0);
});

test("test purchases pay no commission, and members can't reach the purchase records", async (t) => {
  const { pg, ctx, purchases, shares, subscribe } = await setup(t);
  subscribe("license-token-1", "vip_monthly", "GPA.7", { testPurchase: {} });
  purchases["products/coins_5/tokens/license-token-2"] = { purchaseState: 0, purchaseType: 0, orderId: "GPA.8" };
  await syncPlaySubscription(ctx, "license-token-1", one);
  await syncPlayCoins(ctx, "coins_5", "license-token-2", one);
  assert.equal(shares.length, 0);

  await pg.exec("reset role;set role authenticated;");
  await assert.rejects(pg.query("select * from blue_date_play_subscriptions"), /permission denied/);
  await assert.rejects(pg.query("select blue_date_play_tier($1)", [one]), /permission denied/);
  assert.equal((await pg.query("select blue_date_my_play() p")).rows[0].p, "vip_monthly");
});

test("purchase tokens can't change the Google address", () => {
  assert.ok(validPlayToken("abc.AO-J1Oz_123456"));
  for (const bad of ["../../x/tokens/1", "short", "a".repeat(2001), "token?x=12345", null, {}])
    assert.equal(validPlayToken(bad), false);
});
