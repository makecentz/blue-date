import assert from "node:assert/strict";
import test from "node:test";
import { discoveryView, isMutualMatch, swipeDecision, swipeThreshold } from "../src/app/(app)/discover/swipe.ts";

test("Mobile opens Swipe, desktop and favorites open Grid by default", () => {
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
    assert.equal(swipeDecision(distance, 5, width), "like");
  }
});

test("A tap, scroll, or diagonal drag cannot like, pass or spend coins", () => {
  for (const [x, y] of [[0, 0], [5, 200], [-100, -110], [120, 105]]) {
    assert.equal(swipeDecision(x, y, 360), null);
  }
});

test("Only positive decisions with explicit server confirmation show a match", () => {
  assert.equal(isMutualMatch("pass", true), false);
  assert.equal(isMutualMatch("like"), false);
  assert.equal(isMutualMatch("super", false), false);
  assert.equal(isMutualMatch("like", true), true);
  assert.equal(isMutualMatch("super", true), true);
});
