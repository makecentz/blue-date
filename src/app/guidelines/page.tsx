import { TextPage } from "@/components/TextPage";
import Link from "next/link";

export default function Policy() {
  return (
    <TextPage title="Community guidelines">
      <p className="text-steel">Web beta · Draft for review · December 22, 2026</p>
      <h2>Respect consent</h2>
      <p>Stop contacting someone when asked. No threats, harassment, hate, stalking, impersonation, coercion, explicit uploads or sharing private information without permission. Never request money, promote investments, offer compensated dating or use automated accounts.</p>
      <h2>Protect minors</h2>
      <p>Blue Date prohibits child sexual abuse and exploitation, grooming and sexual material involving minors. Report suspected minors or exploitation immediately through Report or Safety in Support. Do not save or resend illegal images. We may restrict accounts, preserve relevant evidence and report to the appropriate authorities.</p>
      <h2>Get help</h2>
      <p>Use Report and Block on a profile. Include dates and relevant details in your report. Call 911 for immediate danger. We review reports and may remove content, suspend access or ban accounts. Use Appeal in Support to request another review.</p>
      <Link className="font-bold text-blue" href="/support">Contact Blue Date support</Link>
    </TextPage>
  );
}
