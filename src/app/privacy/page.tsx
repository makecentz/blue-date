import { TextPage } from "@/components/TextPage";
import Link from "next/link";

export default function Policy() {
  return (
    <TextPage title="Privacy policy">
      <p className="text-steel">Web beta · Draft for review · December 22, 2026</p>
      <h2>What we collect</h2>
      <p>We process email and sign-in records, date of birth, profile information, preferences, city, work schedule, optional availability, photos, trade proof, likes, views, matches, messages, blocks, safety reports, referrals, purchases and support correspondence. We use this information to run matching, deliver messages, verify eligibility, prevent abuse, resolve requests and reconcile billing.</p>
      <h2>Who sees what</h2>
      <p>Approved profiles display age, gender, interests, city, work and profile details. Members can identify shared availability. Profile photos use public URLs that can be copied and shared. Avoid posting your home address, employer details or exact routine. Profile visits are recorded for Viewed You unless incognito or VIP applies. Chat participants can save or share what you send.</p>
      <h2>Providers and storage</h2>
      <p>Supabase provides authentication, database, file storage and live messaging. Stripe handles payment details and processes ID images and selfies for identity comparison. Blue Date receives verification status, customer and transaction references. Hosting services process network and request data. Session cookies maintain sign-in and a referral cookie attributes eligible purchases. Referral partners can see commission activity.</p>
      <h2>Retention and choices</h2>
      <p>Profile data and chat history remain stored while your account is active. Trade evidence is kept in private storage for review. Request access, correction, deletion or a copy through Support. We may verify ownership and retain relevant billing, abuse or dispute records where required or necessary. Deletion requests require manual review. Clearing availability opts you out of time matching. Please report suspected accounts belonging to children immediately.</p>
      <Link className="font-bold text-blue" href="/support">Contact Blue Date support</Link>
    </TextPage>
  );
}
