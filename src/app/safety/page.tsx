import { TextPage } from "@/components/TextPage";

export const metadata = { title: "Safety" };

export default function SafetyPage() {
  return (
    <TextPage title="Stay safe">
      <p>Blue Date was built to keep scammers and fast-money hustlers out. Here&apos;s how we do it, and how you can help.</p>
      <h2>What we do</h2>
      <ul>
        <li>Every profile is reviewed by our membership team before it goes live.</li>
        <li>Members confirm their ID. Trade pros upload proof of their trade for a Trade Verified badge.</li>
        <li>Chat warns you when someone mentions money, payment apps, gift cards or crypto.</li>
        <li>Reports are reviewed fast. Confirmed scammers are banned.</li>
      </ul>
      <h2>What you can do</h2>
      <ul>
        <li>Never send money, gift cards or crypto to someone you met online. No matter the story.</li>
        <li>Keep chatting on Blue Date until you&apos;ve met in person and feel safe.</li>
        <li>Meet in a public place and tell a friend where you&apos;ll be.</li>
        <li>Trust your gut. If something feels off, report and block.</li>
      </ul>
      <p>In an emergency, call 911.</p>
    </TextPage>
  );
}
