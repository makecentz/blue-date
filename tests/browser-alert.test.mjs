import assert from "node:assert/strict";
import { test } from "node:test";
import { showBrowserAlert } from "../src/app/(app)/notifications/browser-alert.ts";

function browser(t, Notification, serviceWorker) {
  globalThis.window = { Notification, navigator: { serviceWorker } };
  t.after(() => { delete globalThis.window; });
}

test("Android shows the settings test and private activity through the worker without subscribing", async (t) => {
  const notices = [];
  const active = {
    active: {},
    async showNotification(title, options) { notices.push({ title, ...options }); },
    get pushManager() { assert.fail("Local alerts must not touch push subscriptions"); },
  };
  let registered = false;
  browser(t, class {
    static permission = "granted";
    constructor() { assert.fail("The Android page constructor is unavailable"); }
  }, {
    async getRegistration(scope) {
      assert.equal(scope, "/");
      return registered ? active : undefined;
    },
    async register(path, options) {
      assert.equal(registered, false);
      assert.equal(path, "/blue-date-sw.js");
      assert.equal(options.scope, "/");
      registered = true;
      return { active: null };
    },
    ready: Promise.resolve(active),
  });
  await showBrowserAlert("test");
  await showBrowserAlert("activity");
  assert.deepEqual(notices, [
    { title: "Blue Date", body: "Browser alerts are on.", tag: "blue-date-test", icon: "/icon-192.png" },
    { title: "Blue Date", body: "You have new activity. Open Blue Date to catch up.", tag: "blue-date", icon: "/icon-192.png" },
  ]);
});

test("desktop fallback focuses the tab, closes the alert and opens activity", async (t) => {
  const notices = [];
  const clicks = [];
  browser(t, class {
    static permission = "granted";
    constructor() { notices.push(this); }
    close() { clicks.push("close"); }
  });
  window.focus = () => clicks.push("focus");
  await showBrowserAlert("activity", () => clicks.push("activity"));
  notices[0].onclick();
  assert.deepEqual(clicks, ["focus", "close", "activity"]);
});

test("revoked permission stops delivery without requesting it again", async (t) => {
  browser(t, { permission: "denied" }, { getRegistration: () => assert.fail("worker accessed") });
  await assert.rejects(showBrowserAlert("activity"), /permission/);
});
