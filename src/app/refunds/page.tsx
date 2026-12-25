import { PolicyReader, PolicySection } from "@/components/PolicyReader";
import { TextPage } from "@/components/TextPage";
import Link from "next/link";

export const metadata = { title: "Billing and refunds" };

export default function Policy() {
  return (
    <TextPage title="Billing and refunds">
      <PolicyReader page="refunds">
        <PolicySection title="Prices and automatic renewal" first>
          <p>Deluxe costs $14.99 a month or $59.99 every six months. VIP costs $29.99 a month. Each payment is charged in full at the start of the period.</p>
          <p><strong>Memberships renew automatically at the same interval until you cancel.</strong> Checkout shows your final total, any discount and the renewal terms before you pay.</p>
          <p>Deluxe includes 10 coins a month and VIP includes 25. Coin packs are one-time purchases and do not renew. Stripe processes website payments.</p>
        </PolicySection>
        <PolicySection title="How to cancel">
          <p>Open Account, choose the billing portal, select your subscription and confirm the cancellation. Cancel before your renewal date to avoid the next charge. Your access normally continues to the end of the period you paid for.</p>
          <p>Closing the site or sending a support request does not cancel billing. If you can’t reach the portal, contact <Link className="font-semibold text-blue underline" href="/support">Support</Link> before your renewal date.</p>
          <p>Deleting your account ends your membership immediately, without an automatic refund.</p>
        </PolicySection>
        <PolicySection title="Request a refund">
          <p>Open <Link className="font-semibold text-blue underline" href="/support?topic=Refund#new">Billing or refund in Support</Link> with your receipt ID, charge date, amount and reason. Report charges you don’t recognize right away.</p>
          <p>We review duplicate charges, failed delivery, accidental renewals and unused purchases individually. We generally do not refund used coins, delivered boosts or membership time that has passed.</p>
        </PolicySection>
        <PolicySection title="Your legal rights">
          <p>Some states give you the right to cancel a dating membership shortly after you buy it, or to a refund in certain situations. Those rights apply in addition to this policy. Tell us your state when you contact Support.</p>
        </PolicySection>
        <PolicySection title="After we decide">
          <p>We post the decision in Support. Approved refunds go to your original payment method, and your bank controls when the money appears.</p>
          <p>A refund may reduce related benefits, unused coins and referral commissions. If you have more information, ask Support to look again.</p>
        </PolicySection>
      </PolicyReader>
      <Link className="block py-3 text-center text-sm font-bold text-blue" href="/support">Contact Blue Date support</Link>
    </TextPage>
  );
}
