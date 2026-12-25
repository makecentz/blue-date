"use client";

import { useState, useEffect } from "react";
import { manageDevice, removeAllPushDevices } from "./push-actions";
import { browserKey } from "../notifications/model";

function keyBytes(key: string) {
  return Uint8Array.from(atob(key.replace(/-/g, "+").replace(/_/g, "/")), (ch) => ch.charCodeAt(0));
}

function sameKey(current: ArrayBuffer, expected: string) {
  const bytes = new Uint8Array(current);
  return keyBytes(expected).every((byte, i) => byte === bytes[i]);
}

function device(sub: PushSubscription) {
  const keys = sub.toJSON().keys;
  return { endpoint: sub.endpoint, keys: { auth: keys?.auth ?? "", p256dh: keys?.p256dh ?? "" } };
}

export function BackgroundPush({ publicKey, member, initialCount }: { publicKey: string | null; member: string; initialCount: number | null }) {
  const [registered, setRegistered] = useState(initialCount);
  const [on, setOn] = useState(false);
  const [confirm, setConfirm] = useState(false);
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
        if (!live) return;
        setOn(result === "enabled");
        if (result === "unavailable") setFeedback("Couldn’t check push status. Refresh to try again.");
        const linked = current.options.applicationServerKey;
        if (result === "enabled" && publicKey && linked && !sameKey(linked, publicKey))
          setFeedback("This device needs to reconnect. Switch background push off and back on.");
        else if (result === "enabled" && Notification.permission !== "granted")
          setFeedback("Browser permission is off. Allow notifications or turn this device off.");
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
  }, [publicKey, member]);

  async function turnOffEverywhere() {
    setBusy(true);
    try {
      if (!(await removeAllPushDevices())) throw new Error();
      setOn(false);
      setRegistered(0);
      setFeedback("Background push is off for your account on all devices.");
    } catch {
      setFeedback("Couldn’t turn off background push. Try again.");
    } finally {
      setConfirm(false);
      setBusy(false);
    }
  }

  async function toggle() {
    setBusy(true);
    setFeedback("");
    setConfirm(false);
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
          await existing.unsubscribe().catch(() => false);
        }
        setOn(false);
        setRegistered((n) => n === null ? null : Math.max(0, n - 1));
        return setFeedback("Background push is off on this device.");
      }
      if (!publicKey) return setFeedback("Background delivery is paused.");
      if (existing) await existing.unsubscribe();
      const sub = await worker.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(publicKey) });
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
      setRegistered((n) => n === null ? null : n + 1);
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
          disabled={busy || (!on && !publicKey)}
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
        {publicKey ? "Receive alerts after closing the site. Alerts show the Blue Date name and follow your saved categories and quiet hours. Turn off before signing out on a shared device." : "Background delivery is paused. You can still turn off notifications on registered devices."}
      </p>
      {(on || registered !== 0 || confirm) && (
        <div className="mt-3 flex flex-wrap items-center gap-3 text-sm font-bold">
          {confirm ? (
            <>
              <button type="button" disabled={busy} className="text-red-700" onClick={turnOffEverywhere}>
                Confirm turn off on all devices
              </button>
              <button type="button" disabled={busy} onClick={() => setConfirm(false)}>Cancel</button>
            </>
          ) : (
            <button type="button" disabled={busy} className="text-blue" onClick={() => setConfirm(true)}>
              Turn off push on all devices
            </button>
          )}
        </div>
      )}
      {feedback && (
        <p role="status" className="mt-2 text-sm font-semibold">
          {feedback}
        </p>
      )}
    </section>
  );
}
