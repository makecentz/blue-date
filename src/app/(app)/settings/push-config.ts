import "server-only";

export function publicPushKey() {
  const pub = process.env.BLUE_DATE_VAPID_PUBLIC_KEY;
  const priv = process.env.BLUE_DATE_VAPID_PRIVATE_KEY;
  const subject = process.env.BLUE_DATE_VAPID_SUBJECT;
  if (
    !process.env.CRON_SECRET ||
    !pub ||
    !priv ||
    !subject ||
    !/^[\w-]{87}$/.test(pub) ||
    !/^[\w-]{43}$/.test(priv) ||
    !/^mailto:[^\s@]+@[^\s@]+\.[^\s@]+$/.test(subject)
  )
    return null;
  return pub;
}

export type Device = { endpoint: string; keys: { p256dh: string; auth: string } };

export function validDevice(d: Device) {
  if (
    !d ||
    typeof d.endpoint !== "string" ||
    d.endpoint.length > 1800 ||
    !d.keys ||
    typeof d.keys.auth !== "string" ||
    typeof d.keys.p256dh !== "string" ||
    !/^[\w-]{87}$/.test(d.keys.p256dh) ||
    !/^[\w-]{22}$/.test(d.keys.auth)
  )
    return false;
  try {
    const url = new URL(d.endpoint);
    // Only browser-vendor push servers are accepted. Reject arbitrary URLs,
    // credentials, custom ports and fragments before storing or dispatching.
    return (
      url.protocol === "https:" &&
      url.href === d.endpoint &&
      !url.port &&
      !url.hash &&
      !url.username &&
      !url.password &&
      url.pathname.length > 1 &&
      (/^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com)$/.test(url.hostname) ||
        /^[a-z0-9-]+\.notify\.windows\.com$/.test(url.hostname))
    );
  } catch {
    return false;
  }
}
