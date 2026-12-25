import { PolicyReader, PolicySection } from "@/components/PolicyReader";
import { PolicyContact } from "@/components/PolicyContact";
import { TextPage } from "@/components/TextPage";
import Link from "next/link";

export const metadata = { title: "Terms of service" };

export default function Policy() {
  return (
    <TextPage title="Terms of service">
      <PolicyReader page="terms">
        <PolicySection title="Agreement and eligibility" first>
          <p>These terms are an agreement between you and Blue Date. By creating an account or using Blue Date, you accept them along with our <Link className="font-semibold text-blue underline" href="/guidelines">community guidelines</Link>, <Link className="font-semibold text-blue underline" href="/privacy">privacy policy</Link> and <Link className="font-semibold text-blue underline" href="/refunds">billing and refund policy</Link>.</p>
          <p>You must be at least 18, live in the United States and be legally able to enter into this agreement. You may not join if we have previously banned you.</p>
          <PolicyContact />
        </PolicySection>
        <PolicySection title="Your account">
          <p>Use your own identity, give accurate information and keep only one account. Men must work in a trade or blue-collar job. We check some applications and may ask for evidence of it. We review every application and may decline membership.</p>
          <p>Keep your email account and sign-in codes private. You are responsible for activity on your account, so tell us promptly if you think someone else has used it.</p>
        </PolicySection>
        <PolicySection title="Verification and safety">
          <p>New members complete a photo ID and selfie check through Stripe before approval. A Trade Verified badge means our team checked someone’s work.</p>
          <p><strong>Blue Date does not run criminal background checks on members.</strong> No badge or review confirms a person’s character, criminal history, intentions or future conduct.</p>
          <p>You decide who to contact and meet, and you are responsible for your own interactions. Meet in public, arrange your own transportation and read our <Link className="font-semibold text-blue underline" href="/safety">safety advice</Link>. We do not guarantee matches or dates.</p>
        </PolicySection>
        <PolicySection title="Your content">
          <p>You own the photos, messages and writing you add. You give Blue Date a non-exclusive, royalty-free license to host, resize, display and deliver them so we can run and moderate the service. The license ends when the content is deleted, except for copies we need to keep for safety, legal or billing reasons and copies other members have saved.</p>
          <p>Upload only material you own or have permission to share. To report content that infringes your copyright or privacy, contact <Link className="font-semibold text-blue underline" href="/support">Support</Link> with its location and the details of your claim.</p>
        </PolicySection>
        <PolicySection title="Membership, coins and renewals">
          <p><strong>Paid plans renew automatically at the price and interval shown at checkout until you cancel.</strong> Our <Link className="font-semibold text-blue underline" href="/refunds">billing and refund policy</Link> explains current prices, how to cancel and how to request a refund.</p>
          <p>Chat between matches requires both people to have an active Deluxe or VIP membership. A Direct Hello sends one message before a match and does not include replies.</p>
          <p>Coins are a license to use features inside Blue Date. They have no cash value, cannot be transferred or redeemed and do not expire while your account is open. Virtual gifts do not pay the recipient.</p>
        </PolicySection>
        <PolicySection title="Rules, suspension and closure">
          <p>Follow the <Link className="font-semibold text-blue underline" href="/guidelines">community guidelines</Link>. Do not break the law, scrape or copy the service, interfere with its security or use it for business solicitation.</p>
          <p>We may remove content, restrict features, or suspend or close accounts for misconduct, unsafe activity or false information. You can ask for another look by choosing Review a decision in <Link className="font-semibold text-blue underline" href="/support?topic=Appeal#new">Support</Link>.</p>
          <p>You can stop using Blue Date at any time and <Link className="font-semibold text-blue underline" href="/delete-account">delete your account</Link> in Settings. Deleting it ends any membership immediately, without an automatic refund.</p>
        </PolicySection>
        <PolicySection title="Disclaimers and liability">
          <p>Blue Date is provided as is and as available. To the extent the law allows, we make no implied warranties and do not promise that the service will be uninterrupted or that members’ statements are true.</p>
          <p>To the extent the law allows, Blue Date is not liable for indirect or consequential losses, or for the conduct of members on or off the service. Nothing in these terms limits liability or consumer rights that cannot legally be limited.</p>
        </PolicySection>
        <PolicySection title="Changes to these terms">
          <p>We may update these terms as Blue Date changes. We will post the new version here with its date and give notice of material changes before they take effect. If you do not agree with a change, stop using Blue Date and cancel any paid plan before it takes effect.</p>
        </PolicySection>
      </PolicyReader>
      <Link className="block py-3 text-center text-sm font-bold text-blue" href="/support">Contact Blue Date support</Link>
    </TextPage>
  );
}
