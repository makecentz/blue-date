"use client";

import { useSyncExternalStore } from "react";
import { COIN_PACKS, PLANS } from "@/lib/plans";

const PLAY = "https://play.google.com/billing";
const APP = "android-app://com.ecomex.bluedate";
const FLAG = "blue-date-android";

type Detail = { itemId: string; price: { currency: string; value: string } };
type DigitalGoods = {
  getDetails: (ids: string[]) => Promise<Detail[]>;
  listPurchases: () => Promise<{ itemId: string; purchaseToken: string }[]>;
};

/** Google Play's purchase service. It only answers inside the installed Android app. */
export async function digitalGoods(): Promise<DigitalGoods | null> {
  const { getDigitalGoodsService } = window as unknown as {
    getDigitalGoodsService?: (method: string) => Promise<DigitalGoods>;
  };
  try {
    return (await getDigitalGoodsService?.call(window, PLAY)) ?? null;
  } catch {
    return null;
  }
}

// Remembered in case browser storage is off.
let seen = false;

/** Android names the app as the referrer of its first page. Later pages in the same window keep the flag. */
function inAndroidApp() {
  if (seen) return true;
  seen = document.referrer === APP || document.referrer.startsWith(APP + "/");
  try {
    if (seen) sessionStorage.setItem(FLAG, "1");
    else seen = sessionStorage.getItem(FLAG) === "1";
  } catch {
    // The referrer still works without storage.
  }
  return seen;
}

const never = () => () => {};

/** True in the Android app, false on the web, null until the page has loaded. */
export const useAndroidApp = () => useSyncExternalStore<boolean | null>(never, inAndroidApp, () => null);

let prices: Record<string, string> = {};
let pricesLoading = false;
const watchers = new Set<() => void>();

function watchPrices(update: () => void) {
  watchers.add(update);
  if (!pricesLoading && inAndroidApp()) {
    pricesLoading = true;
    digitalGoods()
      .then((service) => service?.getDetails([...Object.keys(PLANS), ...Object.keys(COIN_PACKS)]))
      .then((details) => {
        prices = Object.fromEntries(
          (details ?? []).map(({ itemId, price }) => [
            itemId,
            new Intl.NumberFormat(undefined, { style: "currency", currency: price.currency }).format(Number(price.value)),
          ]),
        );
        watchers.forEach((notify) => notify());
      })
      .catch(() => {
        // Google shows the price again before anyone pays.
      });
  }
  return () => {
    watchers.delete(update);
  };
}
const noPrices: Record<string, string> = {};

/** Google Play's own prices, in the member's currency. Empty on the web. */
export const usePlayPrices = () => useSyncExternalStore(watchPrices, () => prices, () => noPrices);

/** Opens Google Play's purchase screen. Returns null if nothing was bought. */
export async function buyWithPlay(item: string, member: string) {
  const request = new PaymentRequest(
    // Google Play ignores this total and charges the price set in Play Console.
    // The account ID is read by app billing libraries newer than 1.2.0.
    [{ supportedMethods: PLAY, data: { sku: item, obfuscatedAccountId: member } }],
    { total: { label: "Total", amount: { currency: "USD", value: "0" } } },
  );
  let response: PaymentResponse;
  try {
    response = await request.show();
  } catch {
    return null;
  }
  const token: string | undefined = response.details?.purchaseToken;
  return token ? { token, finish: (ok: boolean) => response.complete(ok ? "success" : "fail") } : null;
}
