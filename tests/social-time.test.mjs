import test from "node:test";
import assert from "node:assert/strict";
import { dateOffset, sharedWindow, suggestedTime, validTime } from "../src/app/(app)/plans/time.ts";

process.env.TZ = "America/New_York";

test("Date suggestions use shared availability in local calendar days", () => {
  const friday = Date.parse("2027-04-16T18:30");
  assert.deepEqual(suggestedTime(["Weekend mornings"], friday), { day: "2027-04-17", period: "mornings" });
  assert.deepEqual(suggestedTime(["Weekday evenings"], friday), { day: "2027-04-19", period: "evenings" });
  assert.equal(sharedWindow("2027-04-18", "afternoons"), "Weekend afternoons");
  assert.equal(sharedWindow("2027-04-19", "afternoons"), "Weekday afternoons");
});

test("Invitation time must be in the future and within 180 days", () => {
  const now = Date.parse("2027-04-16T17:30");
  assert.equal(validTime("2027-04-16T17:30", now), false);
  assert.equal(validTime("2027-04-16T17:31", now), true);
  assert.equal(validTime(dateOffset("2027-04-16", 180) + "T17:30", now), true);
  assert.equal(validTime(dateOffset("2027-04-16", 180) + "T17:31", now), false);
  assert.equal(validTime("2027-04-31T12:00", now), false);
});

test("Skipped clock times are rejected and day navigation crosses daylight-saving changes", () => {
  const now = Date.parse("2027-03-13T20:30");
  assert.equal(dateOffset("2027-03-13", 1), "2027-03-14");
  assert.equal(dateOffset("2027-11-07", 1), "2027-11-08");
  assert.equal(validTime("2027-03-14T02:30", now), false);
  assert.equal(validTime("2027-03-14T03:30", now), true);
  assert.equal(dateOffset("2028-03-01", -1), "2028-02-29");
});
