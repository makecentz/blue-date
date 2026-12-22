import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import ts from "typescript";

// Real server modules, injected in-memory service boundaries. No credentials or network access.
function fixture() {
  const member = "12345678-1234-1234-1234-123456789012";
  const filename = "87654321-4321-4321-4321-210987654321.jpg";
  const signup = member + "/signup-" + filename;
  const review = member + "/review-" + filename;
  const env = { OPENAI_API_KEY: "fixture" };
  const calls = [], audit = [], queue = [];
  const state = { paused: false, blocked: false, reserved: 0, allow: true, failed: false };
  const db = {
    async rpc(name, input) {
      assert.equal(name, "blue_date_assistant_reserve");
      assert.equal(input.uid, member);
      if (state.allow) state.reserved++;
      return { data: state.allow };
    },
    from(table) {
      const filter = {};
      return {
        select() { return this; }, limit() { return this; }, order() { return this; },
        gte() { return this; }, in() { return this; },
        eq(key, value) { filter[key] = value; return this; },
        async maybeSingle() {
          if (table === "staff_log") return { data: state.paused ? { target: "pause" } : null };
          if (table === "profiles") return { data: { photos: [signup] } };
          if (table === "blue_date_profile_media") return { data: filter.kind === "photo" && filter.path === review ? { id: "fixture" } : null };
          throw Error("Unexpected lookup");
        },
        async insert(records) {
          assert.equal(table, "staff_log");
          audit.push(...records);
          return {};
        },
        then(resolve) {
          if (table === "blue_date_assistant_usage") return resolve({ count: 1, data: [{ attempts: state.reserved }] });
          if (table === "reports") return resolve({ data: state.blocked ? [{}] : [] });
          assert.equal(table, "staff_log");
          const data = audit.filter((record) => record.operation === filter.operation);
          resolve({ data, count: data.length });
        },
      };
    },
    storage: { from(bucket) {
      assert.equal(bucket, "blue-date-profiles");
      return { async download() { return { data: new Blob([Uint8Array.of(255,216,255,217)], { type: "image/jpeg" }) }; } };
    } },
  };
  async function provider(url, options) {
    calls.push({ url, body: JSON.parse(options.body) });
    if (state.failed) throw Error("Simulated outage");
    return { ok: true, json: async () => url.endsWith("/moderations")
      ? { results: [{ flagged: true }] }
      : { status: "completed", output: [{ content: [{ type: "output_text", text: "Hi there!" }] }] } };
  }
  const modules = {
    "server-only": {}, "next/server": { after: (job) => queue.push(job) },
    "@/lib/session": { requireMember: async () => ({ profile: { id: member } }) },
    "@/lib/supabase/server": { createServiceClient: () => db },
    "@/lib/profile-details": {},
  };
  function load(path) {
    const source = readFileSync(new URL("../src/" + path + ".ts", import.meta.url), "utf8");
    const { outputText } = ts.transpileModule(source, {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    });
    const exports = {};
    new Function("exports", "require", "fetch", "process", outputText)(
      exports, (name) => modules[name], provider, { env },
    );
    return exports;
  }
  modules["@/lib/ai-controls"] = load("lib/ai-controls");
  modules["@/lib/profile-media"] = load("lib/profile-media");
  modules["./tools"] = load("app/(app)/assistant/tools");
  const checks = load("lib/photo-screening");
  async function screen(consent, path = signup, stage = "signup") {
    checks.scheduleChecks(consent, { member, stage, paths: [path] });
    while (queue.length) await queue.shift()();
  }
  return { env, calls, state, signup, review, screen, audit, checks, ...load("app/(app)/assistant/actions") };
}

test("A key alone cannot spend money or send images, and unknown models and invalid caps fail closed", async () => {
  const f = fixture();
  await f.screen(true);
  for (const budget of ["", "-1", "0", "181", "3.5"]) {
    f.env.BLUE_DATE_COACH_DAILY_REQUESTS = budget;
    await f.requestSuggestion("bio", "I like jazz", true);
  }
  f.env.BLUE_DATE_COACH_DAILY_REQUESTS = "2";
  f.env.BLUE_DATE_COACH_MODEL = "unexpected";
  await f.requestSuggestion("bio", "I like jazz", true);
  assert.equal(f.calls.length, 0);
  assert.equal(f.state.reserved, 0);
});

test("Server enforces consent, sensitive text filtering, owner pause, tier reservation and lower site budget", async () => {
  const f = fixture();
  f.env.BLUE_DATE_COACH_DAILY_REQUESTS = "1";
  const request = () => f.requestSuggestion("bio", "I like jazz", true);
  await f.requestSuggestion("bio", "I like jazz", false);
  await f.requestSuggestion("bio", "My password is secret", true);
  f.state.paused = true;
  await request();
  f.state.paused = false;
  f.state.allow = false;
  await request();
  assert.equal(f.calls.length, 0);
  f.state.allow = true;
  assert.equal((await request()).text, "Hi there!");
  assert.ok((await request()).error);
  assert.equal(f.calls.length, 1);
  assert.equal(f.calls[0].body.store, false);
  assert.equal(f.calls[0].body.model, "gpt-4.1-nano");
  assert.equal(f.calls[0].body.max_output_tokens, 320);
  assert.equal(f.state.reserved, 1);
});

test("Skipped checks, private files, reported accounts and suspended checks stay local", async () => {
  const f = fixture();
  f.env.BLUE_DATE_PHOTO_SCREENING = "openai";
  await f.screen(false);
  await f.screen("true");
  await f.screen(true, f.review.replace("review-", "media-"), "review");
  f.state.blocked = true;
  await f.screen(true);
  f.state.blocked = false;
  f.state.paused = true;
  await f.screen(true);
  assert.equal(f.calls.length, 0);
  assert.equal(f.audit.length, 0);
});

test("A consented check sends bytes only, marks the right photo and falls back to manual review on failure", async () => {
  const f = fixture();
  f.env.BLUE_DATE_PHOTO_SCREENING = "openai";
  await f.screen(true);
  assert.equal(f.calls.length, 1);
  assert.equal(f.calls[0].url, "https://api.openai.com/v1/moderations");
  assert.deepEqual(f.calls[0].body.input, [{ type: "image_url", image_url: { url: "data:image/jpeg;base64,/9j/2Q==" } }]);
  const hints = await f.checks.reviewHints([f.signup, f.review]);
  assert.equal(hints.get(f.signup), "flag");
  assert.equal(hints.has(f.review), false);
  const other = f.signup.replace("12345678-", "aaaaaaaa-");
  assert.equal((await f.checks.reviewHints([other])).has(other), false);
  f.state.failed = true;
  await f.screen(true, f.review, "review");
  assert.equal(f.calls.length, 2);
  assert.equal(f.audit.at(-1).note, "manual");
  assert.equal(JSON.stringify(f.audit).includes("base64"), false);
  assert.equal(JSON.stringify(f.audit).includes(".jpg"), false);
});
