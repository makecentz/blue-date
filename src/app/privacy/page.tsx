import { PolicyReader, PolicySection } from "@/components/PolicyReader";
import { TextPage } from "@/components/TextPage";
import Link from "next/link";

export default function Policy() {
  return (
    <TextPage title="Privacy policy">
      <PolicyReader page="privacy">
        <PolicySection title="What we collect" first>
          <p>
            We process email and sign-in records, date of birth, profile information, preferences, city, work schedule,
            optional availability, photos, trade proof, likes, views, matches, messages, blocks, safety reports,
            referrals, purchases and support correspondence. We use this information to run matching, deliver messages,
            verify eligibility, prevent abuse, resolve requests and reconcile billing.
          </p>
        </PolicySection>
        <PolicySection title="Who sees what">
          <p>
            Approved profiles display age, gender, interests, city, work and profile details. Members can identify
            shared availability. Profile photos use public URLs that can be copied and shared. Avoid posting your home
            address, employer details or exact routine. Profile visits are recorded for Viewed You unless incognito or
            VIP applies. Chat participants can save or share what you send.
          </p>
        </PolicySection>
        <PolicySection title="Optional features">
          <p>
            We store your favorites, saved searches, notification choices, event bookings and date invitations.
            Distances are approximate and use city information. Activity indicators are optional. Marking yourself Off
            the clock advertises availability for four hours. Hidden contacts use a private label and a salted email
            digest, matched against the address recorded at signup or approval. An alternate email may still appear.
          </p>
          <p>
            Members can see approved introductions and public poll results. Private album access and message
            attachments depend on permissions. Recipients may save media before you revoke access. Audio and video
            calls, when available, use a relay and require microphone or camera access. The app does not record calls.
            Support can review reported content.
          </p>
          <p>
            Resend delivers sign-in links and enabled email alerts. If optional AI drafting is available and you choose
            it, the text you submit goes to OpenAI. Do not include contact details, other people’s messages or
            sensitive information. Local suggestions stay on your device. We count AI requests for daily limits.
            OpenAI may retain submitted drafts for abuse monitoring.
          </p>
          <p>
            Our team reviews new profile photos in private storage before publishing them. If you opt in for a
            particular application or upload, we may send those profile photos to OpenAI for a content safety check.
            We record your choice and a brief screening result for review. Moderators make all decisions. You can
            skip this check. Private albums, trade documents, identity evidence, chat attachments and introductions
            are excluded. Read more about{" "}
            <a className="underline" href="https://developers.openai.com/api/docs/guides/your-data" rel="noreferrer"
               target="_blank">OpenAI data handling</a>.
          </p>
        </PolicySection>
        <PolicySection title="Providers and storage">
          <p>
            Supabase provides authentication, database, file storage and live messaging. Stripe handles payment details
            and processes ID images and selfies for identity comparison. Blue Date receives verification status,
            customer and transaction references. Hosting services process network and request data. Session cookies
            maintain sign-in and a referral cookie attributes eligible purchases. Referral partners can see commission
            activity.
          </p>
        </PolicySection>
        <PolicySection title="Retention and choices">
          <p>
            Profile data and chat history remain stored while your account is active. Trade evidence is kept in private
            storage for review. You can delete your account at any time in Settings. This removes your profile, uploads,
            matches and messages, and asks Stripe to erase your ID check and saved payment details. Accounts with an
            open safety review are deleted after our team checks them. Request access, correction or a copy through
            Support. We may verify ownership and retain relevant billing, abuse or dispute records where required or
            necessary. Clearing availability opts you out of time matching. Please report suspected
            accounts belonging to children immediately.
          </p>
        </PolicySection>
      </PolicyReader>
      <Link className="block py-3 text-center text-sm font-bold text-blue" href="/support">
        Contact Blue Date support
      </Link>
    </TextPage>
  );
}
