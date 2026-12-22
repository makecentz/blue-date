import { test } from "node:test";
import assert from "node:assert/strict";
import { explain, refine } from "../src/lib/discovery.ts";

const a = {
  age: 28,
  city: "Philadelphia",
  state: "PA",
  distance: 0,
  shared: ["Weekend mornings"],
  details: { interests: ["Hiking"] },
  score: 85,
  trade: "Electrician",
  id_verified: true,
};
const b = {
  age: 36,
  city: "Trenton",
  state: "NJ",
  distance: 35,
  shared: ["Weekday afternoons"],
  details: null,
  score: null,
  id_verified: false,
};
const c = {
  age: 34,
  city: "Unknown",
  state: "PA",
  distance: null,
  shared: [],
  details: null,
  score: 90,
  id_verified: false,
};
test("Fit is only shown for comparable answers and explains every positive factor", () => {
  assert.deepEqual(explain({}, {}, [], [], []), { score: null, reasons: [] });
  assert.equal(explain({}, {}, a.shared, [], []).score, null);
  assert.deepEqual(explain({ schedule: "day" }, { schedule: "night" }, a.shared, ["Hiking"], ["Hiking"]), {
    score: 85,
    reasons: ["Weekend mornings", "Hiking"],
  });
});
test("City distance excludes unknowns when filtering and keeps them last when sorting", () => {
  const people = [c, b, a];
  assert.deepEqual(refine(people, { radius: "30" }, [], false), [a]);
  assert.deepEqual(refine(people, { sort: "distance" }, [], false), [a, b, c]);
  assert.deepEqual(people, [c, b, a]);
  assert.deepEqual(refine(people, { category: "weekend" }, [], false), [a]);
  assert.deepEqual(refine(people, { category: "lunch" }, [], false), [b]);
  assert.deepEqual(refine(people, { category: "verified" }, [], false), [a]);
  assert.deepEqual(refine(people, { category: "common" }, ["Hiking"], false), [a]);
});
test("Basic and premium filters respect membership changes and missing profile details", () => {
  assert.deepEqual(refine([a, b], { trade: a.trade }, [], false), [a, b]);
  assert.deepEqual(refine([a, b], { trade: a.trade }, [], true), [a]);
  assert.deepEqual(refine([a, b, c], { score: "89" }, [], true), [c]);
  assert.deepEqual(refine([a, b, c], { min: "29", max: "35" }, [], false), [c]);
});
