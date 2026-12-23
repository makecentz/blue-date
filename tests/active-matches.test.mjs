import test from "node:test";
import assert from "node:assert/strict";
import { activeMatches } from "../src/lib/active-matches.ts";

// Exercise both member-scoped reads with the same order and filters as PostgREST.
function memberDb(failed) {
  const rows = {
    blue_date_inbox: [
      { match_id: "direct", partner: "A", archived: false, matched_at: 10 },
      { match_id: "archived", partner: "B", archived: true, matched_at: 30 },
      { match_id: "older", partner: "C", archived: false, matched_at: 20 },
      { match_id: "latest", partner: "D", archived: false, matched_at: 40 },
    ],
    matches: [
      { id: "direct", paid_open: true },
      { id: "archived", paid_open: false },
      { id: "older", paid_open: false },
      { id: "latest", paid_open: false },
      { id: "no-longer-visible", paid_open: false },
    ],
  };
  function query(name) {
    let data = rows[name];
    return {
      select() { return this; },
      eq(field, flag) {
        data = data.filter(row => row[field] === flag);
        return this;
      },
      order(field, { ascending }) {
        if (name === failed) return { data: null, error: new Error(name) };
        return {
          data: [...data].sort((a, b) => (a[field] - b[field]) * (ascending ? 1 : -1)),
          error: null,
        };
      },
    };
  }
  return { rpc: query, from: query };
}

test("Home and Likes show visible mutual matches, newest first, without Direct Hello chats", async () => {
  const { data, error } = await activeMatches(memberDb());
  assert.equal(error, null);
  assert.deepEqual(data.map(row => row.partner), ["D", "C"]);
});

test("Both member queries must succeed to show matches", async () => {
  for (const missing of ["matches", "blue_date_inbox"]) {
    const { data, error } = await activeMatches(memberDb(missing));
    assert.equal(error.message, missing);
    assert.deepEqual(data, []);
  }
});
