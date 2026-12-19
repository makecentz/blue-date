import { TextPage } from "@/components/TextPage";

export const metadata = { title: "Terms" };

export default function TermsPage() {
  return (
    <TextPage title="Terms of service">
      <p><b>Draft for review by a lawyer before launch.</b></p>
      <ul>
        <li>You must be 18 or older and live in the United States to join.</li>
        <li>Men&apos;s profiles must belong to people who work a trade or blue collar job, and must verify it.</li>
        <li>You agree to our community values: work ethic, respect, loyalty and family. We can reject or remove any profile that doesn&apos;t meet them.</li>
        <li>Subscriptions renew automatically until you cancel. You can cancel anytime in your account.</li>
        <li>Coins are one-time purchases. They don&apos;t expire, have no cash value, and aren&apos;t refundable except where the law requires.</li>
        <li>Never ask other members for money. Doing so gets you banned.</li>
      </ul>
    </TextPage>
  );
}
