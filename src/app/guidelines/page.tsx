import { PolicyReader, PolicySection } from "@/components/PolicyReader";
import { TextPage } from "@/components/TextPage";
import Link from "next/link";

export const metadata = { title: "Community guidelines" };

export default function Policy() {
  return (
    <TextPage title="Community guidelines">
      <PolicyReader page="guidelines">
        <PolicySection title="Be real" first>
          <p>Use your own name, photos, age and work history. No fake profiles, impersonation, automated accounts or second accounts.</p>
        </PolicySection>
        <PolicySection title="Respect consent">
          <p>Stop contacting someone when they ask or block you. We do not allow threats, harassment, hate, stalking or coercion.</p>
          <p>Do not upload explicit content, or share someone’s private information, photos or messages without permission.</p>
        </PolicySection>
        <PolicySection title="No scams or solicitation">
          <p>Never ask members for money, gift cards or cryptocurrency, promote investments, advertise a business or offer compensated dating. Report anyone who does.</p>
        </PolicySection>
        <PolicySection title="Protect minors">
          <p>Blue Date is only for people 18 and older. We prohibit child sexual abuse and exploitation, grooming and any sexual material involving minors.</p>
          <p>Report a suspected minor or exploitation immediately using Report on a profile or <Link className="font-semibold text-blue underline" href="/support?topic=Safety#new">Safety in Support</Link>. Do not save or resend illegal images. We may restrict accounts, preserve evidence and report to the appropriate authorities.</p>
        </PolicySection>
        <PolicySection title="Report a problem">
          <p>Use Report and Block on a profile, and include dates and details. In immediate danger, call 911 first.</p>
        </PolicySection>
        <PolicySection title="What happens next">
          <p>We review reports and may remove content, suspend access or ban accounts. If you disagree with a decision about your account, choose <Link className="font-semibold text-blue underline" href="/support?topic=Appeal#new">Review a decision</Link> in Support.</p>
        </PolicySection>
      </PolicyReader>
      <Link className="block py-3 text-center text-sm font-bold text-blue" href="/support">Contact Blue Date support</Link>
    </TextPage>
  );
}
