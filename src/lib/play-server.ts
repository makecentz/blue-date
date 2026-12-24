import "server-only";
import { SignJWT, createRemoteJWKSet, importPKCS8, jwtVerify } from "jose";
import { recordCommission } from "@/lib/commissions";
import { COIN_PACKS, MONTHLY_PLAN_COINS, PLANS, type PlanKey } from "@/lib/plans";
import { PLAY_PACKAGE, PlayGone, type PlayContext } from "@/lib/play";
import type { getSession } from "@/lib/session";
import { getStripe, siteUrl } from "@/lib/stripe";
import { createServiceClient } from "@/lib/supabase/server";

const pushEmail = () => process.env.BLUE_DATE_PLAY_PUSH_EMAIL;

function serviceAccount(): { client_email: string; private_key: string } | null {
  try {
    const key = JSON.parse(process.env.BLUE_DATE_PLAY_SERVICE_ACCOUNT ?? "");
    return typeof key.client_email === "string" && typeof key.private_key === "string" ? key : null;
  } catch {
    return null;
  }
}

/** Purchases stay off until Google can both answer lookups and report refunds and cancellations. */
export const playEnabled = () =>
  Boolean(serviceAccount() && pushEmail() && process.env.SUPABASE_SERVICE_ROLE_KEY);

let access: { token: string; expires: number } | null = null;

async function accessToken() {
  if (access && access.expires > Date.now()) return access.token;
  const account = serviceAccount();
  if (!account) throw new Error("Google Play is not configured");
  const audience = "https://oauth2.googleapis.com/token";
  const assertion = await new SignJWT({ scope: "https://www.googleapis.com/auth/androidpublisher" })
    .setProtectedHeader({ alg: "RS256", typ: "JWT" })
    .setIssuer(account.client_email)
    .setAudience(audience)
    .setIssuedAt()
    .setExpirationTime("10m")
    .sign(await importPKCS8(account.private_key, "RS256"));
  const response = await fetch(audience, {
    method: "POST",
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error("Google sign-in failed: " + response.status);
  const body = await response.json();
  access = { token: body.access_token, expires: Date.now() + (body.expires_in - 120) * 1000 };
  return access.token;
}

async function google(path: string, method: "GET" | "POST" = "GET") {
  const url = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${PLAY_PACKAGE}/purchases/`;
  const response = await fetch(url + path, {
    method,
    headers: { authorization: "Bearer " + (await accessToken()) },
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  if (response.status === 410) throw new PlayGone();
  // Purchase tokens are private, so errors never include the path.
  if (!response.ok) throw new Error("Google Play lookup failed: " + response.status);
  return method === "GET" ? response.json() : null;
}

async function stripeTier(customer: string | null) {
  if (!customer || !process.env.STRIPE_SECRET_KEY) return null;
  const { data } = await getStripe().subscriptions.list({ customer, status: "all", limit: 20 });
  const active = data.filter((sub) => ["active", "trialing", "past_due"].includes(sub.status));
  const tiers = active.map((sub) => {
    const plan = (Object.keys(PLANS) as PlanKey[]).find(
      (key) => process.env[PLANS[key].envPrice] === sub.items.data[0]?.price.id,
    );
    return plan && PLANS[plan].tier;
  });
  return tiers.includes("vip") ? "vip" : tiers.includes("deluxe") ? "deluxe" : null;
}

export function playContext(): PlayContext {
  const db = createServiceClient();
  return {
    db,
    google,
    stripeTier,
    commission: (member, ref, kind, cents) => recordCommission(db, member, ref, kind, cents),
    plans: PLANS,
    packs: COIN_PACKS,
    planCoins: MONTHLY_PLAN_COINS,
  };
}

/** The tier a member holds through Google Play, so a Stripe change doesn't remove it. */
export async function playTier(db: PlayContext["db"], member: string): Promise<string | null> {
  if (!playEnabled()) return null;
  const { data } = await db.rpc("blue_date_play_tier", { uid: member }).throwOnError();
  return data as string | null;
}

/** What the store buttons need to know about the signed-in member. */
export async function storeMember(session: Awaited<ReturnType<typeof getSession>> | null) {
  const profile = session?.profile;
  const play = playEnabled();
  let playPlan: string | null = null;
  if (session && profile && play && profile.tier !== "free") {
    const { data } = await session.supabase.rpc("blue_date_my_play");
    playPlan = data;
  }
  return { id: profile?.id ?? null, play, playPlan };
}

const googleKeys = createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs"));

/** Checks that a message was signed by Google for our Pub/Sub subscription. */
export async function verifiedPush(request: Request) {
  const token = request.headers.get("authorization")?.match(/^Bearer (.+)$/)?.[1];
  if (!token) return false;
  try {
    const { payload } = await jwtVerify(token, googleKeys, {
      issuer: ["https://accounts.google.com", "accounts.google.com"],
      audience: siteUrl() + "/api/google-play",
      algorithms: ["RS256"],
    });
    return payload.email_verified === true && payload.email === pushEmail();
  } catch {
    return false;
  }
}
