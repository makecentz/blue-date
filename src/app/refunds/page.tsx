import { PolicyReader, PolicySection } from "@/components/PolicyReader";
import { TextPage } from "@/components/TextPage";
import Link from "next/link";

export default function Policy() {
  return (
    <TextPage title="Billing and refunds">
      <PolicyReader page="refunds">
        <PolicySection title="What you pay" first>
          <p>Deluxe renews at $14.99 monthly or $59.99 every six months, charged in full. VIP renews at $29.99 monthly. Check the final total, discounts and renewal terms before paying. Deluxe includes 10 coins per month and VIP includes 25. Coin packs are one-time purchases.</p>
        </PolicySection>
        <PolicySection title="Stop renewal">
          <p>Open Account and follow the billing portal link. Choose your subscription, cancel and confirm. Check the end date in the portal and keep the confirmation. Cancel before renewal to prevent the next charge. Access normally continues through the paid period. Closing your browser or submitting a support request does not cancel billing.</p>
        </PolicySection>
        <PolicySection title="Request a refund">
          <p>Open Support, select Refund and provide your receipt ID, charge date, amount and reason. Report unauthorized charges promptly. We review duplicate charges, failed delivery, accidental renewals and unused purchases individually. Used coins, delivered boosts and elapsed subscription time generally do not qualify for discretionary refunds. All mandatory cancellation and refund rights apply.</p>
        </PolicySection>
        <PolicySection title="Bought through Google Play">
          <p>Google Play charges you for purchases made in the Blue Date Android app, at the price shown in the app. To stop renewal, open Google Play, choose Payments and subscriptions, then Subscriptions. You can ask Google Play for a refund or contact Blue Date support. Removing the app does not cancel a membership.</p>
        </PolicySection>
        <PolicySection title="After review">
          <p>Check Support for the decision. Approved refunds go to the original payment method. Your bank controls when the credit appears. We may adjust associated benefits, unused coins and referral commissions to reflect a full or partial refund. Ask Support to reconsider if you have additional information.</p>
        </PolicySection>
      </PolicyReader>
      <Link className="block py-3 text-center text-sm font-bold text-blue" href="/support">Contact Blue Date support</Link>
    </TextPage>
  );
}
