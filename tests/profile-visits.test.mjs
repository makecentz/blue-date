import assert from "node:assert/strict";
import test from "node:test";
import { groupVisits, prepareVisits } from "../src/app/(app)/viewed/visits.ts";

const now = Date.parse("2026-12-20T14:30:00.000Z");
const row = {
  viewer: "member-id",
  display_name: "Member",
  city: "Philadelphia",
  state: "PA",
  photo: "/private.jpg",
  viewed_at: new Date(now).toISOString(),
  revealed: false,
  free_reveal_available: true,
};

test("unrevealed visitors reach the browser with only the reveal timestamp", () => {
  const { visits, free } = prepareVisits([row], false, false, now);
  assert.deepEqual(visits, [{ at: row.viewed_at, person: null }]);
  assert.equal(free, true);
  assert.equal(prepareVisits([{ ...row, free_reveal_available: false }], false, false, now).free, false);
  assert.equal(prepareVisits([{ ...row, free_reveal_available: undefined }], false, false, now).free, false);
});

test("history and paid feeds cannot display a paid reveal action", () => {
  for (const [history, paid] of [[false, true], [true, false]]) {
    const { visits, free } = prepareVisits([row, { ...row, revealed: true }], history, paid, now);
    assert.equal(free, false);
    assert.equal(visits.length, 1);
    assert.equal(visits[0].person.id, row.viewer);
  }
});

test("visitor count uses a rolling week while rows use local calendar dates", () => {
  const local = new Date(2026, 11, 20, 0, 5).getTime();
  const week = 7 * 86400000;
  const rows = [0, 600000, week, week + 1].map((delta) => ({
    ...row, viewed_at: new Date(local - delta).toISOString(),
  }));
  const { visits, weekly } = prepareVisits(rows, false, false, local);
  assert.equal(weekly, 3);
  const { Today, Yesterday, Earlier } = groupVisits(visits, local);
  assert.equal(Today.length, 1);
  assert.equal(Yesterday.length, 1);
  assert.equal(Earlier.length, 2);
});
