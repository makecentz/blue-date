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
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#edf5ff">
<title>Reconnect · Blue Date</title>
<style>
* { box-sizing: border-box; }
body {
  display: grid;
  place-items: center;
  min-height: 100vh;
  min-height: 100dvh;
  margin: 0;
  padding: max(1.5rem,env(safe-area-inset-top)) max(1rem,env(safe-area-inset-right))
    max(1.5rem,env(safe-area-inset-bottom)) max(1rem,env(safe-area-inset-left));
  background:
    repeating-radial-gradient(circle at 82% 22%,transparent 0 3.5rem,#ffffff91 3.5rem calc(3.5rem + 1px)),
    radial-gradient(ellipse at 80% 18%,#bbdeff,transparent 63%),
    linear-gradient(145deg,#fff,#edf5ff);
  font: 1rem system-ui,sans-serif;
  color: #091c40;
}
main {
  width: min(100%,26rem);
  padding: clamp(1.5rem,6vw,2.75rem);
  background: white;
  text-align: center;
  border-radius: 2rem;
  box-shadow: 0 24px 55px -22px #16499f36,0 2px 6px #10357008;
}
strong {
  display: inline-flex;
  align-items: center;
  font-size: 1.4rem;
  font-weight: 800;
  letter-spacing: -.05em;
}
strong svg { width: 2rem; margin-right: .4rem; }
span { color: #1e5eff; }
h1 { font-size: clamp(1.9rem,7vw,2.45rem); letter-spacing: -.045em; line-height: 1.1; margin: 1.6rem 0 .8rem; }
p { color: #485e7d; line-height: 1.6; margin: 0 0 1.65rem; }
button {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: .65rem;
  width: 100%;
  border: none;
  border-radius: 99px;
  padding: .85rem 1rem;
  font: inherit;
  font-weight: 750;
  color: white;
  background: linear-gradient(115deg,#246cff,#154dec);
  box-shadow: 0 10px 20px -9px #1559efa8;
  cursor: pointer;
}
button:focus-visible { outline: 3px solid #0b2a66; outline-offset: 4px; }
button:active { background: #1142c8; }
button svg { width: 1.75rem; padding: .3rem; border-radius: 50%; background: #ffffff30; }
</style></head>
<body><main>
  <strong aria-label="Blue Date">
    <svg aria-hidden="true" viewBox="0 0 1000 855">
      <defs>
        <linearGradient id="heart" x2="0" y2="1">
          <stop stop-color="#3196ff"/><stop offset=".54" stop-color="#1558ff"/><stop offset="1" stop-color="#0038c7"/>
        </linearGradient>
        <linearGradient id="collar" x2="0" y2="1">
          <stop stop-color="#62d4ff"/><stop offset="1" stop-color="#145cf8"/>
        </linearGradient>
      </defs>
      <path fill="url(#heart)" d="M500 175C452 68 370 0 264 0C111 0 0 129 0 282C0 467 183 616 453 833Q500 873 547 833C817 616 1000 467 1000 282C1000 129 889 0 736 0C630 0 548 68 500 175Z"/>
      <path fill="#003095" d="M8 350L480 343L287 555ZM992 350L520 343L713 555Z"/>
      <path fill="url(#collar)" d="M87 72L464 350L301 526L8 350Q-29 189 87 72ZM913 72L536 350L699 526L992 350Q1029 189 913 72Z"/>
      <path fill="#fff" d="M426 303L500 363L574 303L500 419Z"/>
      <circle cx="500" cy="528" r="41" fill="#fff"/>
    </svg>Blue<span>Date</span>
  </strong>
  <h1>Can’t <span>connect</span></h1>
  <p>Check your connection and try again. If you were signing in, reopen the link in your email.</p>
  <form action="/home">
    <button>Try again
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
        <path d="M20 5v6h-6M20 11a8 8 0 1 0-2.25 6.75"/>
      </svg>
    </button>
  </form>
</main></body></html>`, {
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
