// Only codeLength may cross the Server Action boundary. The credentials go to
// the recipient through Resend and expire together after either is redeemed.
export function emailContent(actionLink: string, otp: string | undefined, now = new Date()) {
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
      html: '<main style="font:16px Arial;color:#102344;max-width:480px;margin:auto;padding:28px">' +
        '<h1>Blue Date</h1><p>Confirm your email to join or sign in.</p><p>Requested ' + requested + '</p>' +
        '<p><a style="display:inline-block;padding:16px 24px;background:#1756df;color:white;border-radius:24px" href="' +
        link + '">Continue to Blue Date</a></p>' +
        (code ? '<p>Or enter this one-time code in Blue Date instead</p><p style="font:bold 28px monospace;letter-spacing:4px">' + code + '</p>' : "") +
        '<p>' + note + '</p></main>',
    },
  };
}
