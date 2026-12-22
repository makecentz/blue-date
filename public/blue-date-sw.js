/* No fetch handler or cached member data. Always render fixed, private copy. */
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
