import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import { emailContent } from "../src/app/login/email-content.ts";
import manifest from "../src/app/manifest.ts";

const read = (path) => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const site = "https://blue-date-git-beta-ecomexperts.vercel.app";

test("the site association, Android origin and launcher shortcuts agree", () => {
  const [statement] = JSON.parse(read("public/.well-known/assetlinks.json"));
  const app = statement.target.package_name;
  assert.equal(app, "com.ecomex.bluedate");
  assert.deepEqual(statement.relation, ["delegate_permission/common.handle_all_urls"]);
  assert.match(statement.target.sha256_cert_fingerprints[0], /^([0-9A-F]{2}:){31}[0-9A-F]{2}$/);
  assert.ok(read("android/app/build.gradle").includes("applicationId = '" + app + "'"));
  const dir = "android/app/src/main/";
  const apk = read(dir + "AndroidManifest.xml");
  assert.ok(apk.includes('android:autoVerify="true"'));
  assert.deepEqual(Array.from(apk.matchAll(/android:host="([^"]+)"/g), m => m[1]), [new URL(site).host]);
  const resources = read(dir + "res/values/strings.xml");
  const reverse = resources.match(/name="asset_statements"[^>]*>(.+?)<\/string>/)[1].replaceAll('\\"', '"');
  assert.equal(JSON.parse(reverse)[0].target.site, site);
  assert.ok(resources.includes(">" + site + manifest().start_url + "</string>"));
  const xml = read(dir + "res/xml/shortcuts.xml");
  const paths = manifest().shortcuts.map(({ url }) => url);
  assert.deepEqual([...xml.matchAll(/android:data="([^"]+)"/g)].map(m => m[1]), paths.map(p => site + p));
  for (const path of paths) assert.ok(read("src/app/(app)" + path + "/page.tsx"));
});

test("Android preview, signed app and installed web app share the member dashboard entry", () => {
  const app = manifest();
  assert.equal(app.id, "/discover", "keep the existing install identity");
  assert.equal(app.start_url, "/home");
  const root = "android/app/src/";
  const strings = read(root + "main/res/values/strings.xml");
  const launch = strings.match(/name="launch_url"[^>]*>([^<]+)</)[1];
  assert.equal(launch, site + app.start_url);
  assert.ok(read(root + "debug/java/app/bluedate/beta/LivePreviewActivity.java")
    .includes('LOCAL + "' + app.start_url + '"'));
  assert.ok(read("src/app/(app)" + app.start_url + "/page.tsx"));
  const mist = strings.match(/name="mist">(#[0-9a-fA-F]+)</)[1].toLowerCase();
  assert.equal(app.background_color, mist);
  assert.equal(app.theme_color, mist);
});

test("signup email uses the public Blue Date PNG without exposing credentials to email image proxies", () => {
  const logo = "/brand/blue-date-email-v1.png";
  const png = readFileSync(new URL("../public" + logo, import.meta.url));
  assert.equal(png.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [720, 180]);
  const action = "https://auth.example/verify?token=private";
  for (const code of ["01234567", undefined]) {
    const { message } = emailContent(action, code, "https://beta.example");
    assert.deepEqual([...message.html.matchAll(/src="([^"]+)"/g)].map(m => m[1]), ["https://beta.example" + logo]);
    assert.match(message.html, /<img [^>]*alt="Blue Date" width="180" height="45"/);
    assert.ok(message.text.includes("Blue Date") && message.text.includes(action));
  }
});

test("a sign-in code only appears with a usable OTP, preserving leading zeros and the email link", () => {
  const url = "https://test.example/verify?token=test&redirect_to=example";
  for (const code of ["012345", "00000012"]) {
    const { codeLength, message } = emailContent(url, code, site);
    assert.equal(codeLength, code.length);
    assert.ok(message.html.includes(code) && message.text.includes(code));
    assert.ok(message.text.includes(url) && message.html.includes("test&amp;redirect_to"));
    assert.ok(!message.subject.includes(code));
  }
  for (const bad of [undefined, "012", "<script>", ""]) {
    const { codeLength, message } = emailContent(url, bad, site);
    assert.equal(codeLength, 0);
    assert.doesNotMatch(message.html + message.text, /one-time code|<script>/);
  }
});

test("web shortcut icons are square and served separately from the tab icon", () => {
  for (const { src, sizes, type } of manifest().icons) {
    assert.notEqual(src, "/icon.svg");
    const file = readFileSync(new URL("../public" + src, import.meta.url));
    if (type === "image/svg+xml") {
      const [, w, h] = file.toString().match(/viewBox="0 0 (\d+) (\d+)"/);
      assert.equal(w, h);
    } else {
      assert.equal(file.readUInt32BE(16), file.readUInt32BE(20));
      assert.equal(sizes, file.readUInt32BE(16) + "x" + file.readUInt32BE(20));
    }
  }
});

function simulateWorker(fetch) {
  const handlers = {};
  const self = {
    location: { origin: site },
    addEventListener(type, fn) { handlers[type] = fn; },
  };
  vm.runInNewContext(read("public/blue-date-sw.js"), { self, URL, Response, fetch });
  return (overrides = {}) => {
    let reply;
    handlers.fetch({
      request: { url: site + "/matches/private", method: "GET", mode: "navigate", ...overrides },
      respondWith(result) { reply = result; },
    });
    return reply;
  };
}

test("offline navigation serves a private retry page without caching or replaying actions", async () => {
  const offline = simulateWorker(async () => { throw new Error("offline"); });
  const response = await offline();
  assert.equal(response.headers.get("cache-control"), "no-store");
  const page = await response.text();
  assert.match(page, /Try again/);
  assert.ok(page.includes('<form action="' + manifest().start_url + '">'));
  assert.doesNotMatch(page, /matches|private|<script>/);
  assert.equal(offline({ method: "POST" }), undefined);
  assert.equal(offline({ mode: "cors" }), undefined);
  assert.equal(offline({ url: site + "/api/stripe/webhook" }), undefined);
  assert.equal(offline({ url: "https://example.com/" }), undefined);
  const redirect = Response.redirect(site + "/login", 307);
  assert.equal(await simulateWorker(async () => redirect)(), redirect);
});
