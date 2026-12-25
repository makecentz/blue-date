import { PolicyReader, PolicySection } from "@/components/PolicyReader";
import { PolicyContact } from "@/components/PolicyContact";
import { TextPage } from "@/components/TextPage";
import Link from "next/link";

export const metadata = { title: "Privacy policy" };

export default function Policy() {
  return (
    <TextPage title="Privacy policy">
      <PolicyReader page="privacy">
        <PolicySection title="Who we are and what we collect" first>
          <p>This policy explains how Blue Date collects, uses and shares personal information.</p>
          <PolicyContact />
          <p><strong>You give us:</strong> your email, date of birth, gender, dating preferences, city, work and schedule, profile answers, photos, trade evidence, messages, reports and support requests.</p>
          <p><strong>We record:</strong> sign-ins, likes, profile views, matches, blocks, purchases, referrals and basic network and request data. We use your city for distances and do not collect your device’s precise location.</p>
          <p><strong>Stripe tells us:</strong> your identity check result and your payment and customer references. We never receive your full card number.</p>
        </PolicySection>
        <PolicySection title="How we use it">
          <p>We use personal information to run your account, suggest and make matches, deliver messages, check eligibility, process purchases, answer support requests, prevent fraud and abuse, and meet legal obligations.</p>
          <p>Some of what you share, such as who you want to date, can be sensitive. We use it to provide the matching you ask for.</p>
        </PolicySection>
        <PolicySection title="What other members see">
          <p>Approved profiles show your age, gender, interests, city, work and profile details. Other members can see when your availability overlaps with theirs, along with approved introductions and public poll results.</p>
          <p>Profile photos have public web addresses that can be copied and shared. Avoid posting your home address, employer details or exact routine.</p>
          <p>Your profile visits appear in Viewed You unless you use incognito or have VIP. People you chat with can save or share what you send, including media you later revoke.</p>
        </PolicySection>
        <PolicySection title="Optional features">
          <p>We store the favorites, saved searches, notification choices, event bookings and date invitations you create. Activity indicators are optional. Off the clock shows you as available for four hours.</p>
          <p>Hidden contacts are stored as a private label and a salted email digest. They are matched against the address recorded at signup or approval, so a person using a different email may still appear.</p>
          <p>Voice and video calls, when available, use a relay and need microphone or camera access. The app does not record calls.</p>
        </PolicySection>
        <PolicySection title="AI features">
          <p>If AI drafting is available and you choose it, the text you submit goes to OpenAI. Leave out contact details, other people’s messages and sensitive information. We count requests to apply daily limits, and OpenAI may retain drafts for abuse monitoring. Local suggestions stay on your device.</p>
          <p>If you opt in when you apply or upload, we may send those profile photos to OpenAI for a content safety check. We keep your choice and a brief result. Our moderators make every decision, and you can skip the check. We do not send private albums, trade documents, ID evidence, chat attachments or introductions.</p>
          <p>Read more about <a className="font-semibold text-blue underline" href="https://developers.openai.com/api/docs/guides/your-data" rel="noreferrer" target="_blank">OpenAI data handling</a>.</p>
        </PolicySection>
        <PolicySection title="Who we share it with">
          <p>We do not sell your personal information or share it for targeted advertising.</p>
          <p>Service providers process information for us: Supabase for sign-in, database, file storage and live messaging; Stripe for payments and ID checks, including your ID images and selfie; Resend for email; and Vercel for hosting. Browser alerts travel through your browser’s notification service.</p>
          <p>Creators who refer members can see their commission activity. We may also disclose information to comply with the law, protect someone’s safety, investigate abuse, or complete a sale or transfer of the business.</p>
        </PolicySection>
        <PolicySection title="Cookies">
          <p>We use cookies to keep you signed in. If you arrive through a creator’s link, a referral cookie lasting up to 60 days credits that creator. We do not use advertising cookies.</p>
        </PolicySection>
        <PolicySection title="How long we keep it">
          <p>We keep profile data and chat history while your account is active. Trade evidence stays in private storage for review. </p>
          <p>Deleting your account removes your profile, photos, other uploads, matches and messages, and asks Stripe to erase your ID check and customer record. Our team reviews accounts with an open safety report before they are deleted. After deletion, we may keep billing, abuse, dispute and legal records for as long as we need them for those purposes.</p>
        </PolicySection>
        <PolicySection title="Your choices and rights">
          <p>In Settings you can download a copy of your data, change your privacy choices and <Link className="font-semibold text-blue underline" href="/delete-account">delete your account</Link>. Contact <Link className="font-semibold text-blue underline" href="/support">Support</Link> to access or correct information you can’t change yourself. We may need to verify that the account is yours.</p>
          <p>Depending on your state, you may have more rights over your personal information. We will not treat you unfairly for using them. If we decline a request, choose Review a decision in <Link className="font-semibold text-blue underline" href="/support?topic=Appeal#new">Support</Link> to appeal.</p>
        </PolicySection>
        <PolicySection title="Security, age limit and changes">
          <p>We use encrypted connections, access rules and private storage, described on our <Link className="font-semibold text-blue underline" href="/security">security page</Link>. No service can guarantee perfect security.</p>
          <p>Blue Date is only for adults. Report a suspected minor’s account immediately through <Link className="font-semibold text-blue underline" href="/support?topic=Safety#new">Support</Link>.</p>
          <p>We will post updates here with a new date and give notice of material changes before they take effect.</p>
        </PolicySection>
      </PolicyReader>
      <Link className="block py-3 text-center text-sm font-bold text-blue" href="/support">Contact Blue Date support</Link>
    </TextPage>
  );
}
