import { PolicyReader, PolicySection } from "@/components/PolicyReader";
import { TextPage } from "@/components/TextPage";
import Link from "next/link";

export default function Policy() {
  return (
    <TextPage title="Community guidelines">
      <PolicyReader page="guidelines">
        <PolicySection title="Respect consent" first>
          <p>Stop contacting someone when asked. No threats, harassment, hate, stalking, impersonation, coercion, explicit uploads or sharing private information without permission. Never request money, promote investments, offer compensated dating or use automated accounts.</p>
        </PolicySection>
        <PolicySection title="Protect minors">
          <p>Blue Date prohibits child sexual abuse and exploitation, grooming and sexual material involving minors. Report suspected minors or exploitation immediately through Report or Safety in Support. Do not save or resend illegal images. We may restrict accounts, preserve relevant evidence and report to the appropriate authorities.</p>
        </PolicySection>
        <PolicySection title="Get help">
          <p>Use Report and Block on a profile. Include dates and relevant details in your report. Call 911 for immediate danger. We review reports and may remove content, suspend access or ban accounts. Use Appeal in Support to request another review.</p>
        </PolicySection>
      </PolicyReader>
      <Link className="block py-3 text-center text-sm font-bold text-blue" href="/support">Contact Blue Date support</Link>
    </TextPage>
  );
}
