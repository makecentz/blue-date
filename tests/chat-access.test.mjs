import test from "node:test";
import assert from "node:assert/strict";
import { chatLock } from "../src/lib/chat-access.ts";

test("The chat prompt asks only the person without a membership to upgrade", () => {
  assert.equal(chatLock("Sam", { self_paid: true, partner_paid: true }), null);
  assert.equal(chatLock("Sam", { self_paid: true, partner_paid: false }).upgrade, false);
  assert.match(chatLock("Sam", { self_paid: true, partner_paid: false }).title, /Sam needs a membership/);
  for (const partner_paid of [true, false]) {
    const lock = chatLock("Sam", { self_paid: false, partner_paid });
    assert.equal(lock.upgrade, true);
    assert.match(lock.title, /Upgrade to chat/);
  }
});
