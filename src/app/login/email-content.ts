// Only codeLength may cross the Server Action boundary. The credentials go to
// the recipient through Resend and expire together after either is redeemed.
export function emailContent(actionLink: string, otp: string | undefined, siteOrigin: string, now = new Date()) {
  // Email clients need an absolute public image URL, independent of the private sign-in link.
  const logo = new URL("/brand/blue-date-email-v1.png", siteOrigin).href;
  const link = actionLink.replaceAll("&", "&amp;").replaceAll('"', "&quot;");
  const code = otp && /^\d{6,10}$/.test(otp) ? otp : "";
  const requested = now.toISOString().replace("T", " ").slice(0, 19) + " UTC";
  const note = "Use the latest email only. Never share this email. If you didn't request it, you can ignore it.";
  return {
    codeLength: code.length,
    message: {
      subject: "Your Blue Date sign-in link · " + requested,
      text: "Sign-in requested " + requested + "\n\nContinue to Blue Date: " + actionLink +
        (code ? "\n\nOr enter this one-time code in Blue Date instead: " + code : "") + "\n\n" + note,
      html: '<main style="font:16px Arial;color:#0a1b3d;background:#fff;max-width:480px;margin:auto;padding:28px">' +
        '<img src="' + logo + '" alt="Blue Date" width="180" height="45" ' +
        'style="display:block;border:0;border-radius:8px;background:#fff;color:#0a1b3d;font:bold 24px Arial,sans-serif">' +
        '<h1 style="font:bold 22px/1.3 Arial,sans-serif;margin:24px 0 0">Confirm your email to join or sign in.</h1><p>Requested ' + requested + '</p>' +
        '<p><a style="display:inline-block;padding:16px 24px;background:#1756df;color:white;border-radius:24px" href="' +
        link + '">Continue to Blue Date</a></p>' +
        (code ? '<p>Or enter this one-time code in Blue Date instead</p><p style="font:bold 28px monospace;letter-spacing:4px">' + code + '</p>' : "") +
        '<p>' + note + '</p></main>',
    },
  };
}
