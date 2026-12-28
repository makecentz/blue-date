import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import test from "node:test";
import { isReviewerEmail, reviewerAccount, reviewerToken } from "../src/lib/reviewer.ts";

const id = randomUUID();
const email = "review@example.test";
const password = randomBytes(24).toString("base64url");
const env = { BLUE_DATE_REVIEWER_ID: id, BLUE_DATE_REVIEWER_EMAIL: email, BLUE_DATE_REVIEWER_PASSWORD: password };

function fake({ user = { id, email }, profile = { status: "approved", is_admin: false }, linked = id } = {}) {
  const calls = [];
  const query = {
    select: () => query,
    eq: (column, value) => (calls.push([column, value]), query),
    maybeSingle: async () => ({ data: profile }),
  };
  const db = () => {
    calls.push("client");
    return {
      from: () => query,
      auth: {
        admin: {
          getUserById: async (value) => (calls.push(["user", value]), { data: { user }, error: null }),
          generateLink: async (input) => {
            calls.push(["link", input]);
            return { data: { user: { id: linked }, properties: { hashed_token: "one-time" } }, error: null };
          },
        },
      },
    };
  };
  return { db, calls };
}

test("reviewer sign-in is off unless every setting is valid", async () => {
  assert.equal(reviewerAccount({}), null);
  for (const key of Object.keys(env)) assert.equal(reviewerAccount({ ...env, [key]: undefined }), null, key);
  assert.equal(reviewerAccount({ ...env, BLUE_DATE_REVIEWER_PASSWORD: "x".repeat(23) }), null);
  assert.equal(reviewerAccount({ ...env, BLUE_DATE_REVIEWER_ID: "not-an-id" }), null);
  assert.equal(reviewerAccount({ ...env, BLUE_DATE_OWNER_ID: id.toUpperCase() }), null);
  const { db, calls } = fake();
  assert.equal(await reviewerToken(email, password, db, {}), null);
  assert.equal(await reviewerToken("", "", db, {}), null);
  assert.deepEqual(calls, []);
});

test("only the configured email and password reach the account", async () => {
  assert.equal(isReviewerEmail(" Review@Example.test ", env), true);
  assert.equal(isReviewerEmail("member@example.test", env), false);
  const { db, calls } = fake();
  for (const [address, secret] of [
    ["member@example.test", password], [email, "wrong"], [email, ""], [email, password + " "], [email, null], [null, password],
  ]) assert.equal(await reviewerToken(address, secret, db, env), null);
  assert.deepEqual(calls, []);
  assert.equal(await reviewerToken(" Review@Example.test ", password, db, env), "one-time");
  assert.deepEqual(calls.slice(1), [["user", id], ["id", id], ["link", { type: "magiclink", email }]]);
});

test("missing, mismatched, unapproved and staff accounts are refused before a link is made", async () => {
  for (const state of [
    { user: null },
    { user: { id, email: "someone@example.test" } },
    { profile: null },
    { profile: { status: "pending", is_admin: false } },
    { profile: { status: "banned", is_admin: false } },
    { profile: { status: "approved", is_admin: true } },
  ]) {
    const { db, calls } = fake(state);
    assert.equal(await reviewerToken(email, password, db, env), null);
    assert.equal(calls.some((call) => call[0] === "link"), false);
  }
  assert.equal(await reviewerToken(email, password, fake({ linked: randomUUID() }).db, env), null);
});
