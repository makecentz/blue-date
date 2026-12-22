import assert from "node:assert/strict";
import * as crypto from "node:crypto";
import fs from "node:fs";
import { test } from "node:test";
import vm from "node:vm";
import ts from "typescript";

// Execute the actual route handlers with no network access, credentials or
// provider imports. Capture attempts, CAS filters and rollback operations.
function fixture() {
  const key = crypto.createECDH("prime256v1");
  do { key.generateKeys(); } while (key.getPrivateKey().length !== 32);
  const env = {
    CRON_SECRET: crypto.randomBytes(32).toString("hex"),
    SUPABASE_SERVICE_ROLE_KEY: "mock",
    RESEND_API_KEY: "re_" + crypto.randomBytes(16).toString("hex"),
    RESEND_FROM_EMAIL: "alerts@example.invalid",
    NEXT_PUBLIC_SITE_URL: "https://example.invalid",
    BLUE_DATE_DIGEST_ENABLED: "true",
    BLUE_DATE_VAPID_PRIVATE_KEY: key.getPrivateKey().toString("base64url"),
    BLUE_DATE_VAPID_PUBLIC_KEY: key.getPublicKey().toString("base64url"),
    BLUE_DATE_VAPID_SUBJECT: "mailto:alerts@example.invalid",
  };
  const state = {
    locked: false,
    status: 201,
    email: "member@example.invalid",
    confirmed: true,
    writes: [],
    attempts: [],
    queues: [],
    push: {
      id: "subscription",
      endpoint: "https://web.push.apple.com/mock",
      p256dh: env.BLUE_DATE_VAPID_PUBLIC_KEY,
      auth_key: crypto.randomBytes(16).toString("base64url"),
      latest: "2026-01-02",
      previous: "2026-01-01",
    },
  };
  const db = {
    auth: {
      admin: {
        async getUserById() {
          return { data: { user: { email: state.email, email_confirmed_at: state.confirmed } } };
        },
      },
    },
    async rpc(name) {
      state.queues.push(name);
      if (name === "blue_date_push_queue") return { data: [state.push] };
      assert.equal(name, "blue_date_digest_queue");
      return { data: [{ member_id: "member", previous: null, total: 3, frequency: "daily" }] };
    },
    from(table) {
      const change = { table, filters: {} };
      state.writes.push(change);
      return {
        delete() { change.deleted = true; return this; },
        update(set) { change.set = set; return this; },
        eq(column, value) { change.filters[column] = value; return this; },
        is(column, value) { return this.eq(column, value); },
        select() { return this; },
        async maybeSingle() { return { data: state.locked ? null : { id: "claimed" } }; },
      };
    },
  };
  const modules = {
    "server-only": {},
    "node:crypto": crypto,
    "@/lib/session": { requireMember: async () => ({ profile: { id: "member" } }) },
    "@/lib/supabase/server": { createServiceClient: () => db },
    "web-push": {
      async sendNotification(device, payload) {
        state.attempts.push({ device, payload });
        if (state.status > 299) throw Object.assign(new Error(), { statusCode: state.status });
      },
    },
  };
  function load(path) {
    const code = ts.transpileModule(fs.readFileSync("src/app/" + path + ".ts", "utf8"), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    }).outputText;
    const exports = {};
    vm.runInNewContext(code, {
      exports, process: { env }, URL, Buffer, Response, AbortSignal,
      require(name) { assert.ok(Object.hasOwn(modules, name), name); return modules[name]; },
      setTimeout(fn) { fn(); },
      async fetch(url, options) {
        state.attempts.push({ url, options });
        return new Response(null, { status: state.status });
      },
    });
    return exports;
  }
  modules["../notifications/config"] = modules["@/app/(app)/notifications/config"] = load("(app)/notifications/config");
  modules["./push-config"] = modules["@/app/(app)/settings/push-config"] = load("(app)/settings/push-config");
  const request = (token = env.CRON_SECRET) => new Request("https://example.invalid", {
    headers: { authorization: "Bearer " + token },
  });
  const digest = load("api/blue-date-digest/route").GET;
  const push = load("api/blue-date-push/route").GET;
  const actions = load("(app)/settings/push-actions");
  return { state, env, actions, digest: (token) => digest(request(token)), push: (token) => push(request(token)) };
}

test("jobs fail closed before touching the database", async () => {
  const { state, env, digest, push } = fixture();
  assert.equal((await push("wrong")).status, 404);
  assert.equal((await digest("wrong")).status, 404);
  env.BLUE_DATE_DIGEST_ENABLED = "false";
  assert.equal((await digest()).status, 404);
  env.BLUE_DATE_DIGEST_ENABLED = "true";
  env.NEXT_PUBLIC_SITE_URL = "https://user@example.invalid";
  assert.equal((await digest()).status, 404);
  env.NEXT_PUBLIC_SITE_URL = "https://example.invalid";
  env.RESEND_FROM_EMAIL = "onboarding@resend.dev";
  assert.equal((await digest()).status, 404);
  env.BLUE_DATE_VAPID_PUBLIC_KEY = "A".repeat(87);
  assert.equal((await push()).status, 404);
  env.CRON_SECRET = "short";
  env.RESEND_FROM_EMAIL = "alerts@example.invalid";
  assert.equal((await digest()).status, 404);
  assert.deepEqual(state.queues, []);
});

test("digests respect confirmed recipients, owner testing, claims and retries", async () => {
  const { state, env, digest } = fixture();
  env.RESEND_TEST_RECIPIENT = "other@example.invalid";
  await digest();
  env.RESEND_TEST_RECIPIENT = state.email;
  state.confirmed = false;
  await digest();
  state.confirmed = true;
  state.locked = true;
  await digest();
  assert.equal(state.attempts.length, 0);
  state.locked = false;
  state.status = 429;
  assert.equal((await digest()).status, 503);
  const rollback = state.writes.at(-1);
  assert.equal(rollback.filters.last_digest, state.writes.at(-2).set.last_digest);
  assert.equal(rollback.set.last_digest, null);
  state.status = 201;
  assert.deepEqual(await (await digest()).json(), { sent: 1, failed: 0 });
  const [failed, success] = state.attempts;
  assert.equal(success.options.headers["Idempotency-Key"], failed.options.headers["Idempotency-Key"]);
  assert.equal(success.url, "https://api.resend.com/emails");
  const body = JSON.parse(success.options.body);
  assert.deepEqual(body.to, [state.email]);
  assert.match(body.text, /3 unread updates/);
  assert.ok(body.text.includes("https://example.invalid/settings#alerts"));
  assert.deepEqual(state.writes.at(-1).filters, { member_id: "member", digest: "daily", last_digest: null });
});

test("push rejects arbitrary hosts, skips duplicate claims and handles provider failures", async () => {
  const { state, push, actions } = fixture();
  const endpoint = state.push.endpoint;
  for (const url of ["http://127.0.0.1/abc", "https://fcm.googleapis.com.invalid/abc",
    "https://fcm.googleapis.com:8888/abc", "https://abc@web.push.apple.com/abc"]) {
    state.push.endpoint = url;
    assert.equal((await push()).status, 503);
  }
  assert.equal(state.writes.length, 0);
  state.push.endpoint = endpoint;
  state.locked = true;
  await push();
  assert.equal(state.attempts.length, 0);
  state.locked = false;
  state.status = 503;
  assert.equal((await push()).status, 503);
  assert.equal(state.writes.at(-1).set.notified_through, state.push.previous);
  assert.equal(state.writes.at(-1).filters.notified_through, state.push.latest);
  state.status = 410;
  assert.equal((await (await push()).json()).expired, 1);
  assert.equal(state.writes.at(-1).deleted, true);
  state.status = 201;
  assert.equal((await (await push()).json()).sent, 1);
  assert.equal(state.attempts.at(-1).payload, undefined);
  assert.equal(await actions.removeAllPushDevices(), true);
  assert.deepEqual(state.writes.at(-1), { table: "blue_date_push_devices", filters: { member_id: "member" }, deleted: true });
});
