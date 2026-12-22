"use client";

import { useState, useEffect } from "react";
import { manageDevice } from "./push-actions";
import { browserKey } from "../notifications/model";

function device(sub: PushSubscription) {
  const keys = sub.toJSON().keys;
  return { endpoint: sub.endpoint, keys: { auth: keys?.auth ?? "", p256dh: keys?.p256dh ?? "" } };
}

export function BackgroundPush({ publicKey, member }: { publicKey: string; member: string }) {
  const [on, setOn] = useState(false);
  const [busy, setBusy] = useState(true);
  const [feedback, setFeedback] = useState("");
  useEffect(() => {
    let live = true;
    async function read() {
      if (!("serviceWorker" in navigator && "PushManager" in window && "Notification" in window)) {
        if (live)
          setFeedback(
            "This browser doesn’t support background push. On iPhone, open the site from your Home Screen.",
          );
        return;
      }
      const worker = await navigator.serviceWorker.getRegistration("/");
      const current = await worker?.pushManager.getSubscription();
      if (current) {
        const result = await manageDevice(device(current), "status");
        if (live) setOn(result === "enabled");
      }
    }
    read()
      .catch(() => {
        if (live) setFeedback("Couldn’t check this browser’s push status.");
      })
      .finally(() => {
        if (live) setBusy(false);
      });
    return () => {
      live = false;
    };
  }, []);
  async function toggle() {
    setBusy(true);
    setFeedback("");
    try {
      if (!("serviceWorker" in navigator && "PushManager" in window && "Notification" in window)) {
        return setFeedback("This browser doesn’t support push.");
      }
      if (!on && (await Notification.requestPermission()) !== "granted")
        return setFeedback("Allow notifications in your browser’s site settings.");
      await navigator.serviceWorker.register("/blue-date-sw.js", { scope: "/" });
      const worker = await navigator.serviceWorker.ready;
      const existing = await worker.pushManager.getSubscription();
      if (on) {
        if (existing) {
          const result = await manageDevice(device(existing), "remove");
          if (result !== "off") return setFeedback("Couldn’t remove this device. Please retry.");
          await existing.unsubscribe();
        }
        setOn(false);
        return setFeedback("Background push is off on this device.");
      }
      if (existing) await existing.unsubscribe();
      const sub = await worker.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: publicKey });
      const result = await manageDevice(device(sub), "add");
      if (result !== "enabled") {
        await sub.unsubscribe();
        return setFeedback(
          result === "limit"
            ? "You have five registered devices. Turn off alerts on another device first."
            : "This browser’s push service couldn’t be registered.",
        );
      }
      setOn(true);
      setFeedback("Background push enabled. Local tab alerts have been turned off to avoid duplicates.");
      try {
        localStorage.setItem(browserKey(member), "off");
        window.dispatchEvent(new Event("blue-date:alerts"));
      } catch {
        /* Browser storage can be unavailable. */
      }
    } catch {
      setFeedback("Couldn’t update background push. Check browser permissions and try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="rounded-3xl border border-line bg-white p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-bold">Background push</h2>
        <button
          type="button"
          disabled={busy}
          onClick={toggle}
          role="switch"
          aria-checked={on}
          aria-label="Background push"
          className="rounded-full bg-ice px-4 py-2 text-sm font-bold text-blue disabled:opacity-60 aria-checked:bg-blue aria-checked:text-white"
        >
          {busy ? "Checking…" : on ? "On" : "Off"}
        </button>
      </div>
      <p className="mt-2 text-sm leading-6 text-steel">
        Receive private alerts after closing the site. Alerts show the Blue Date name and follow your saved
        categories and quiet hours. Turn off before signing out on a shared device.
      </p>
      {feedback && (
        <p role="status" className="mt-2 text-sm font-semibold">
          {feedback}
        </p>
      )}
    </section>
  );
}
