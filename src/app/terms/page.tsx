import { TextPage } from "@/components/TextPage";
import Link from "next/link";

export default function Policy() {
  return (
    <TextPage title="Terms of service">
      <p className="text-steel">Web beta · Draft for review · December 22, 2026</p>
      <h2>Joining Blue Date</h2>
      <p>By joining you agree to these terms and the community guidelines. You must be at least 18, live in the United States, use your own identity and maintain one accurate account. Men must work in a trade or blue-collar job and provide evidence. We review applications and may decline membership. Protect your email and sign-in codes and report unauthorized use promptly.</p>
      <h2>Checks and meeting people</h2>
      <p>New approvals require photo ID and selfie verification through Stripe. A Trade Verified badge records review of work evidence. Neither badge establishes criminal history, character or future safety. You decide who to contact and meet. Meet in public and arrange your own transportation. Matches and dates are never guaranteed.</p>
      <h2>Your content</h2>
      <p>You retain ownership of your photos and writing. Give Blue Date permission to host, resize, display and deliver them to run and moderate the service. Upload only material you have permission to share. Respect the privacy and copyright of others. Report unauthorized content through Support with the location and details of your claim.</p>
      <h2>Membership and purchases</h2>
      <p>Mutual matches can chat for free. Optional plans renew at the interval shown at checkout until canceled. Coins buy in-service features, have no cash value, cannot be transferred or redeemed and do not expire while the account remains open. Virtual gifts convey no payment to recipients. See Billing and refunds for cancellation and purchase review.</p>
      <h2>Enforcement and changes</h2>
      <p>We may restrict access, remove content or close accounts for misconduct, unsafe activity or false information. Ask Support for review or account closure. We may update these beta terms as features change and will present material changes before they take effect. Applicable consumer rights remain available.</p>
      <Link className="font-bold text-blue" href="/support">Contact Blue Date support</Link>
    </TextPage>
  );
}
