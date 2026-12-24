"use client";

import { useEffect, useSyncExternalStore } from "react";
import { useAndroidApp } from "@/lib/android-app";

function observeConnection(refresh: () => void) {
  window.addEventListener("offline", refresh);
  window.addEventListener("online", refresh);
  return () => {
    window.removeEventListener("offline", refresh);
    window.removeEventListener("online", refresh);
  };
}

export function AppConnectivity() {
  // Notes on the first page that the Android app opened this window.
  useAndroidApp();
  const online = useSyncExternalStore(observeConnection, () => navigator.onLine, () => true);
  useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      // Install the offline page without asking for or enrolling in notifications.
      navigator.serviceWorker.register("/blue-date-sw.js", { scope: "/" }).catch(() => {
        // The site also works with browser storage disabled.
      });
    }
  }, []);

  if (online) return null;
  return (
    <div role="status" className="fixed inset-x-0 top-0 z-[100] bg-navy px-4 pb-2 pt-[calc(.5rem+env(safe-area-inset-top))] text-center text-sm font-bold text-white">
      You’re offline. Reconnect before sending messages or saving changes.
    </div>
  );
}
