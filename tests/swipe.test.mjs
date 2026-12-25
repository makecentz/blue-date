import { test } from "node:test";
import assert from "node:assert/strict";
import { discoveryView, isMutualMatch, swipeDecision, swipeThreshold } from "../src/app/(app)/discover/swipe.ts";

test("The first mobile view is swipe, while desktop and favorites open in grid", () => {
  assert.equal(discoveryView(false, true, null), "Swipe");
  assert.equal(discoveryView(false, false, null), "Grid");
  assert.equal(discoveryView(true, true, "Swipe"), "Grid");
  assert.equal(discoveryView(false, true, "Grid"), "Grid");
  assert.equal(discoveryView(false, false, "Swipe"), "Swipe");
  assert.equal(discoveryView(true, true, "List"), "List");
  assert.equal(discoveryView(false, true, "unknown"), "Swipe");
});

test("A deliberate left swipe passes and a right swipe likes on small and large screens", () => {
  for (const width of [240, 320, 400, 720]) {
    const distance = swipeThreshold(width);
    assert.ok(distance >= 64 && distance <= 110);
    assert.equal(swipeDecision(distance - 1, 0, width), null);
    assert.equal(swipeDecision(-distance, 5, width), "pass");
    assert.equal(swipeDecision(distance, -5, width), "like");
  }
});

test("A tap, scroll, or diagonal drag cannot like, pass or spend coins", () => {
  for (const [dx, dy] of [[0, 0], [4, -2], [110, 120], [-110, -120], [0, -250], [150, 145]]) {
    assert.equal(swipeDecision(dx, dy, 350), null);
  }
});

test("Only positive decisions with explicit server confirmation show a match", () => {
  for (const kind of ["pass", "like", "super"]) {
    assert.equal(isMutualMatch(kind), false);
    assert.equal(isMutualMatch(kind, false), false);
    assert.equal(isMutualMatch(kind, true), kind !== "pass");
  }
});
