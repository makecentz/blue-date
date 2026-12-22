import { TextPage } from "@/components/TextPage";
import Link from "next/link";

export default function Policy() {
  return (
    <TextPage title="Billing and refunds">
      <p className="text-steel">Web beta · Draft for review · December 22, 2026</p>
      <h2>What you pay</h2>
      <p>Deluxe renews at $14.99 monthly or $59.99 every six months, charged in full. VIP renews at $29.99 monthly. Check the final total, discounts and renewal terms before paying. Deluxe includes 10 coins per month and VIP includes 25. Coin packs are one-time purchases.</p>
      <h2>Stop renewal</h2>
      <p>Open Account and follow the billing portal link. Choose your subscription, cancel and confirm. Check the end date in the portal and keep the confirmation. Cancel before renewal to prevent the next charge. Access normally continues through the paid period. Closing your browser or submitting a support request does not cancel billing.</p>
      <h2>Request a refund</h2>
      <p>Open Support, select Refund and provide your receipt ID, charge date, amount and reason. Report unauthorized charges promptly. We review duplicate charges, failed delivery, accidental renewals and unused purchases individually. Used coins, delivered boosts and elapsed subscription time generally do not qualify for discretionary refunds. All mandatory cancellation and refund rights apply.</p>
      <h2>After review</h2>
      <p>Check Support for the decision. Approved refunds go to the original payment method. Your bank controls when the credit appears. We may adjust associated benefits, unused coins and referral commissions to reflect a full or partial refund. Ask Support to reconsider if you have additional information.</p>
      <Link className="font-bold text-blue" href="/support">Contact Blue Date support</Link>
    </TextPage>
  );
}
