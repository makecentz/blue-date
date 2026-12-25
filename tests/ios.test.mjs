import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import manifest from "../src/app/manifest.ts";

const read = (path) => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const plist = read("ios/Info.plist");
const value = (key) => plist.match(new RegExp(`<key>${key}</key>\\s*<string>([^<]+)</string>`))?.[1];

test("the iPhone app opens the same beta site and start page as Android", () => {
  const android = read("android/app/src/main/res/values/strings.xml").match(/name="launch_url"[^>]*>([^<]+)</)[1];
  assert.equal(value("BDStartURL"), android);
});

test("iPhone Home Screen shortcuts match the web app's", () => {
  const items = [...plist.matchAll(/ShortcutItemType<\/key>\s*<string>([^<]+)<\/string>\s*<key>UIApplicationShortcutItemTitle<\/key>\s*<string>([^<]+)</g)];
  assert.deepEqual(items.map(([, url, name]) => ({ name, url })), manifest().shortcuts);
});

test("the iPhone app explains camera and microphone use and has an opaque App Store icon", () => {
  assert.ok(value("NSCameraUsageDescription") && value("NSMicrophoneUsageDescription"));
  const path = "ios/BlueDate/Assets.xcassets/AppIcon.appiconset/icon.png";
  assert.ok(existsSync(new URL("../" + path, import.meta.url)));
  const icon = readFileSync(new URL("../" + path, import.meta.url));
  assert.deepEqual([icon.readUInt32BE(16), icon.readUInt32BE(20)], [1024, 1024]);
  assert.equal(icon[25], 2, "RGB without an alpha channel");
});
