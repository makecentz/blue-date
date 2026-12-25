async function alertWorker(workers: ServiceWorkerContainer) {
  const registration =
    (await workers.getRegistration("/")) ?? (await workers.register("/blue-date-sw.js", { scope: "/" }));
  if (registration.active) return registration;
  // ready never rejects, even when a new worker fails to activate.
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      workers.ready,
      new Promise<null>((resolve) => {
        timer = setTimeout(() => resolve(null), 8000);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

// Local alerts use the same private wording as push, but never subscribe a device.
export async function showBrowserAlert(kind: "test" | "activity", openFeed?: () => void) {
  const { Notification, navigator } = window;
  if (Notification?.permission !== "granted") throw new Error("Notification permission is off.");
  const options = {
    body: kind === "test" ? "Browser alerts are on." : "You have new activity. Open Blue Date to catch up.",
    tag: kind === "test" ? "blue-date-test" : "blue-date",
    icon: "/icon-192.png",
  };

  // Android requires persistent notifications. Clicks go through blue-date-sw.js.
  const workers = navigator.serviceWorker;
  if (workers) {
    const active = await alertWorker(workers).catch(() => null);
    if (typeof active?.showNotification === "function") {
      await active.showNotification("Blue Date", options);
      return;
    }
  }

  // Older desktop browsers may only support page notifications.
  const notice = new Notification("Blue Date", options);
  if (kind === "test") {
    setTimeout(() => notice.close(), 2500);
  } else {
    notice.onclick = () => {
      window.focus();
      notice.close();
      openFeed?.();
    };
  }
}
