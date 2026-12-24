"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { btn } from "@/components/ui";
import { buyWithPlay, digitalGoods, useAndroidApp, usePlayPrices } from "@/lib/android-app";
import { COIN_PACKS, PLANS, type CoinPackKey, type PlanKey } from "@/lib/plans";
import { openBillingPortal, startCheckout } from "./actions";
import { CheckoutButton } from "./CheckoutButton";
import { confirmPlayPurchases } from "./play-actions";

/** `play` is whether Google Play purchases are switched on. `playPlan` is the plan bought there. */
export type StoreMember = { id: string | null; play: boolean; playPlan: string | null };
type Item = PlanKey | CoinPackKey;
type ButtonProps = { store: StoreMember; variant: keyof typeof btn; label: React.ReactNode };

const wide = " w-full !px-3 text-center";

/** Google Play doesn't allow the Android app to lead to another way to pay. */
export function WebOnly({ children }: { children: React.ReactNode }) {
  return useAndroidApp() === false ? children : null;
}

export function Price({ item }: { item: Item }) {
  return usePlayPrices()[item] ?? { ...PLANS, ...COIN_PACKS }[item].price;
}

async function restore() {
  const purchases = (await (await digitalGoods())?.listPurchases()) ?? [];
  if (!purchases.length) return [];
  return confirmPlayPurchases(purchases.map(({ itemId, purchaseToken }) => ({ item: itemId, token: purchaseToken })));
}

const CHECKED = "blue-date-play-checked:";

/** Once per visit, picks up purchases that finished while Blue Date was closed. */
export function RestorePlayPurchases({ member }: { member: string }) {
  const app = useAndroidApp();
  const router = useRouter();
  useEffect(() => {
    if (!app) return;
    try {
      if (sessionStorage.getItem(CHECKED + member)) return;
      sessionStorage.setItem(CHECKED + member, "1");
    } catch {
      return;
    }
    restore().then(
      (results) => results.includes("done") && router.refresh(),
      () => sessionStorage.removeItem(CHECKED + member),
    );
  }, [app, member, router]);
  return null;
}

const messages = {
  done: "Thank you. Your purchase is ready to use.",
  pending: "Google Play is waiting for your payment. We’ll add your purchase when it clears.",
  "other-account": "This purchase belongs to a different Blue Date account.",
  ignored: "The purchase wasn’t completed.",
  failed: "We couldn’t confirm your purchase yet. Reopen the app in a few minutes. You won’t be charged twice.",
};

function PlayButton({ store, item, variant, label }: ButtonProps & { item: Item }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function buy() {
    if (!store.id) return;
    setBusy(true);
    setMessage("");
    let result: keyof typeof messages = "failed";
    try {
      if (!(await digitalGoods())) {
        setMessage("Update Blue Date and Chrome in Google Play, then try again.");
        return;
      }
      const purchase = await buyWithPlay(item, store.id);
      if (purchase) {
        const [confirmed] = await confirmPlayPurchases([{ item, token: purchase.token }]).catch(() => []);
        result = confirmed ?? "failed";
        await purchase.finish(result === "done" || result === "pending").catch(() => {});
      } else {
        // Google also stops here when an earlier purchase was never confirmed.
        result = (await restore()).find((status) => status !== "ignored") ?? "ignored";
      }
      setMessage(messages[result]);
      if (result === "done") router.refresh();
    } catch {
      setMessage(messages.failed);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2">
      <button type="button" onClick={buy} disabled={busy || !store.play} className={btn[variant] + wide}>
        {busy ? "Opening Google Play…" : label}
      </button>
      <p role="status" className="text-center text-xs font-semibold">
        {store.play ? message : "Purchases aren’t available in the app yet."}
      </p>
    </div>
  );
}

export function PurchaseButton({ store, item, variant, label }: ButtonProps & { item: Item }) {
  const app = useAndroidApp();
  if (app === null) return <button type="button" disabled className={btn[variant] + wide}>{label}</button>;
  // Signed-out visitors go through the checkout action, which sends them to sign in first.
  if (app && store.id) return <PlayButton store={store} item={item} variant={variant} label={label} />;
  return (
    <form action={startCheckout}>
      <input type="hidden" name="item" value={item} />
      <CheckoutButton variant={variant} label={label} />
    </form>
  );
}

export function ManageMembership({ store, variant, label }: ButtonProps) {
  const app = useAndroidApp();
  if (store.playPlan) {
    const query = new URLSearchParams({ sku: store.playPlan, package: "com.ecomex.bluedate" });
    return (
      <a className={btn[variant] + wide} href={"https://play.google.com/store/account/subscriptions?" + query}>
        Manage in Google Play
      </a>
    );
  }
  if (app === null) return <button type="button" disabled className={btn[variant] + wide}>{label}</button>;
  if (app) {
    return (
      <p className="text-center text-sm font-semibold">
        This membership isn’t billed by Google Play, so it can’t be changed in this app.
      </p>
    );
  }
  return (
    <form action={openBillingPortal}>
      <CheckoutButton variant={variant} label={label} />
    </form>
  );
}
