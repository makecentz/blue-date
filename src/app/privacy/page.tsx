import { TextPage } from "@/components/TextPage";

export const metadata = { title: "Privacy" };

export default function PrivacyPage() {
  return (
    <TextPage title="Privacy policy">
      <p><b>Draft for review by a lawyer before launch.</b></p>
      <ul>
        <li>We collect what you put in your profile, your photos, your messages and how you use the site.</li>
        <li>Trade proof documents are only seen by our membership team and are stored privately.</li>
        <li>ID checks are handled by our verification provider. We don&apos;t store your ID images.</li>
        <li>Payments are handled by Stripe. We never see your full card number.</li>
        <li>When someone views your profile, we record it so the &ldquo;Viewed you&rdquo; feature works. VIP and incognito members aren&apos;t recorded.</li>
        <li>You can ask us to delete your account and data at any time.</li>
      </ul>
    </TextPage>
  );
}
