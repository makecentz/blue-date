import { PolicyReader, PolicySection } from "@/components/PolicyReader";
import { TextPage } from "@/components/TextPage";
import Link from "next/link";

export default function Policy() {
  return (
    <TextPage title="Terms of service">
      <PolicyReader page="terms">
        <PolicySection title="Joining Blue Date" first>
          <p>By joining you agree to these terms and the community guidelines. You must be at least 18, live in the United States, use your own identity and maintain one accurate account. Men must work in a trade or blue-collar job and provide evidence. We review applications and may decline membership. Protect your email and sign-in codes and report unauthorized use promptly.</p>
        </PolicySection>
        <PolicySection title="Checks and meeting people">
          <p>New approvals require photo ID and selfie verification through Stripe. A Trade Verified badge records review of work evidence. Neither badge establishes criminal history, character or future safety. You decide who to contact and meet. Meet in public and arrange your own transportation. Matches and dates are never guaranteed.</p>
        </PolicySection>
        <PolicySection title="Your content">
          <p>You retain ownership of your photos and writing. Give Blue Date permission to host, resize, display and deliver them to run and moderate the service. Upload only material you have permission to share. Respect the privacy and copyright of others. Report unauthorized content through Support with the location and details of your claim.</p>
        </PolicySection>
        <PolicySection title="Membership and purchases">
          <p>Chat between matches requires both people to have an active Deluxe or VIP membership. A Direct Hello sends one message before a match and does not include replies. Optional plans renew at the interval shown at checkout until canceled. Coins buy in-service features, have no cash value, cannot be transferred or redeemed and do not expire while the account remains open. Virtual gifts convey no payment to recipients. See Billing and refunds for cancellation and purchase review.</p>
        </PolicySection>
        <PolicySection title="Enforcement and changes">
          <p>We may restrict access, remove content or close accounts for misconduct, unsafe activity or false information. Ask Support for review or account closure. We may update these beta terms as features change and will present material changes before they take effect. Applicable consumer rights remain available.</p>
        </PolicySection>
      </PolicyReader>
      <Link className="block py-3 text-center text-sm font-bold text-blue" href="/support">Contact Blue Date support</Link>
    </TextPage>
  );
}
