import { test } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { configuredRelay, shortLivedServers } from "../src/app/(app)/matches/turn.ts";
import { describe, invitation } from "../src/app/(app)/matches/call-state.ts";

const cf = { BLUE_DATE_TURN_KEY_ID: "fixture-key", BLUE_DATE_TURN_KEY_API_TOKEN: "fixture-secret" };

test("incomplete configurations disable calling, existing coturn keeps priority", async () => {
  assert.equal(configuredRelay({}), null);
  assert.equal(configuredRelay({ BLUE_DATE_TURN_KEY_ID: cf.BLUE_DATE_TURN_KEY_ID }), null);
  assert.equal(
    configuredRelay({ BLUE_DATE_TURN_URL: "stun:example.invalid", BLUE_DATE_TURN_SECRET: "dummy" }),
    null,
  );
  const provider = configuredRelay({
    ...cf,
    BLUE_DATE_TURN_URL: "turns:relay.example.invalid:443?transport=tcp",
    BLUE_DATE_TURN_SECRET: "dummy",
  });
  assert.equal(provider.kind, "coturn");
  const [server] = await shortLivedServers(provider, "test-member", () =>
    assert.fail("No external API for coturn"),
  );
  assert.equal(server.urls, provider.urls);
  assert.match(server.username, /^\d+:test-member$/);
  assert.ok(Math.abs(Number(server.username.split(":")[0]) - Date.now() / 1000 - 3700) < 3);
  assert.equal(server.credential, createHmac("sha1", "dummy").update(server.username).digest("base64"));
});

test("Cloudflare adapter issues bounded credentials and forwards only relay URLs", async () => {
  const provider = configuredRelay(cf);
  const relayUrls = [
    "turn:turn.cloudflare.com:3478?transport=udp",
    "turns:turn.cloudflare.com:443?transport=tcp",
  ];
  const turns = await shortLivedServers(provider, "ignored-member", async (url, opts) => {
    assert.equal(
      url,
      "https://rtc.live.cloudflare.com/v1/turn/keys/fixture-key/credentials/generate-ice-servers",
    );
    assert.equal(opts.method, "POST");
    assert.equal(opts.cache, "no-store");
    assert.equal(opts.headers.Authorization, "Bearer fixture-secret");
    assert.deepEqual(JSON.parse(opts.body), { ttl: 3700 });
    return Response.json({
      iceServers: [
        { urls: ["stun:stun.cloudflare.com:3478"] },
        {
          urls: [...relayUrls, "turn:turn.cloudflare.com:53", "stun:stun.cloudflare.com:443"],
          username: "participant",
          credential: "short-lived",
          extra: "ignored",
        },
      ],
    });
  });
  assert.deepEqual(turns, [{ urls: relayUrls, username: "participant", credential: "short-lived" }]);
});

test("relay errors never cause a direct fallback", async () => {
  const provider = configuredRelay(cf);
  for (const transport of [
    async () => new Response(null, { status: 401 }),
    async () => Response.json({ iceServers: [{ urls: ["stun:stun.cloudflare.com:3478"] }] }),
    async () =>
      Response.json({ iceServers: [{ urls: ["turn:unknown.test:3478"], username: "u", credential: "p" }] }),
    async () => {
      throw new Error("timeout");
    },
  ])
    assert.equal(await shortLivedServers(provider, "member", transport), null);
});

test("only a live unanswered incoming call rings", () => {
  const now = Date.now();
  const pending = {
    caller: "them",
    offer: "sdp",
    answer: null,
    expires_at: new Date(now + 45000).toISOString(),
  };
  assert.equal(invitation(pending, "me", now), true);
  assert.equal(invitation(pending, "them", now), false);
  assert.equal(invitation(pending, "me", now + 45000), false);
  assert.equal(invitation({ ...pending, offer: null }, "me", now), false);
  assert.equal(invitation({ ...pending, answer: "accepted from another tab" }, "me", now), false);
});

test("WebRTC waits for gathering and fails closed for empty or direct candidate sets", async () => {
  const relay = "a=candidate:1 1 udp 10 192.0.2.10 1540 typ relay raddr 0.0.0.0 rport 0";
  const host = "a=candidate:1 1 udp 10 192.0.2.12 1540 typ host";
  const pc = Object.assign(new EventTarget(), {
    iceGatheringState: "gathering",
    localDescription: { sdp: "" },
    setLocalDescription() {
      setTimeout(() => {
        this.iceGatheringState = "complete";
        this.localDescription.sdp = relay;
        this.dispatchEvent(new Event("icegatheringstatechange"));
      }, 1);
    },
  });
  assert.equal(await describe(pc), relay);
  for (const sdp of ["", host, relay + "\r\n" + host]) {
    await assert.rejects(
      describe({ iceGatheringState: "complete", localDescription: { sdp }, setLocalDescription() {} }),
      /Relay/,
    );
  }
});
