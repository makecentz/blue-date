import { createHmac } from "node:crypto";

type Provider =
  | { kind: "coturn"; urls: string; secret: string }
  | { kind: "cloudflare"; keyId: string; token: string };

// Read from server components and actions only. Never serialize a provider to the browser.
export function configuredRelay(env: Record<string, string | undefined> = process.env): Provider | null {
  const urls = env.BLUE_DATE_TURN_URL?.trim();
  const secret = env.BLUE_DATE_TURN_SECRET?.trim();
  if (urls && secret && /^turns?:[^\s@/#]+(?:\?transport=(?:tcp|udp))?$/i.test(urls))
    return { kind: "coturn", urls, secret };
  const keyId = env.BLUE_DATE_TURN_KEY_ID?.trim();
  const token = env.BLUE_DATE_TURN_KEY_API_TOKEN?.trim();
  if (keyId && token && /^[\w-]+$/.test(keyId)) return { kind: "cloudflare", keyId, token };
  return null;
}

// Include a short connection window beyond the max one-hour call.
const ttl = 3700;
export async function shortLivedServers(
  provider: Provider,
  userId: string,
  transport: typeof fetch = fetch,
): Promise<RTCIceServer[] | null> {
  if (provider.kind === "coturn") {
    const username = Math.floor(Date.now() / 1000 + ttl) + ":" + userId;
    const credential = createHmac("sha1", provider.secret).update(username).digest("base64");
    return [{ urls: provider.urls, username, credential }];
  }
  try {
    const response = await transport(
      "https://rtc.live.cloudflare.com/v1/turn/keys/" +
        encodeURIComponent(provider.keyId) +
        "/credentials/generate-ice-servers",
      {
        method: "POST",
        cache: "no-store",
        redirect: "error",
        headers: {
          Authorization: "Bearer " + provider.token,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ ttl }),
        signal: AbortSignal.timeout(7000),
      },
    );
    if (!response.ok) return null;
    const payload = (await response.json()) as { iceServers?: RTCIceServer[] };
    if (!Array.isArray(payload.iceServers)) return null;
    const servers: RTCIceServer[] = [];
    for (const { urls, username, credential } of payload.iceServers) {
      if (typeof username !== "string" || !username || typeof credential !== "string" || !credential)
        continue;
      // Cloudflare also sends STUN entries. Never add a direct fallback.
      const relays = (Array.isArray(urls) ? urls : [urls]).filter(
        (url) =>
          typeof url === "string" &&
          /^turns?:turn\.cloudflare\.com:(3478|5349|80|443)(?:\?transport=(?:tcp|udp))?$/i.test(url),
      );
      if (relays.length) servers.push({ urls: relays, username, credential });
    }
    return servers.length ? servers : null;
  } catch {
    return null;
  }
}
