// Serve a static, self-contained retry screen only when a document can't be
// reached. Never cache profiles, chats, authorization responses or payments.
self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || request.mode !== "navigate") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;
  event.respondWith(
    fetch(request).catch(() => new Response(`<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Reconnect · Blue Date</title>
<style>
body{display:grid;place-items:center;margin:0;min-height:100vh;min-height:100dvh;background:#f5f8ff;color:#102344;font:16px system-ui,sans-serif}
main{max-width:23rem;margin:1.25rem;text-align:center}strong{color:#1e5eff}h1{font-size:2rem;letter-spacing:-.04em;margin:.8em 0 .3em}
p{line-height:1.6;margin:.5em 0 1.6em}button{background:#164dd8;color:white;font:inherit;font-weight:700;border:0;border-radius:2rem;padding:1rem 2rem}
</style></head><body><main><strong>Blue Date</strong><h1>Can’t connect</h1>
<p>Check your connection and try again. If you were signing in, reopen the link in your email.</p>
<form action="/discover"><button>Try again</button></form></main></body></html>`, {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
        "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'",
      },
    })),
  );
});

// Notifications never include names or message contents.
self.addEventListener("push", (event) => {
  event.waitUntil(
    self.registration.showNotification("Blue Date", {
      body: "You have new activity. Open Blue Date to catch up.",
      icon: "/icon-192.png",
      tag: "blue-date",
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(self.clients.openWindow("/notifications"));
});
