import Link from "next/link";
import {
  CreditCardIcon,
  FileLockIcon,
  FlagIcon,
  IdentificationCardIcon,
  KeyIcon,
  LockKeyIcon,
  UserCheckIcon,
} from "@phosphor-icons/react/ssr";
import { TextPage } from "@/components/TextPage";
import { btn } from "@/components/ui";

export const metadata = { title: "Security and compliance" };

const protections = [
  [LockKeyIcon, "Encrypted connections", "Everything sent between your device and Blue Date travels over HTTPS."],
  [KeyIcon, "No passwords to steal", "You sign in with a link or code sent to your email."],
  [CreditCardIcon, "Payments by Stripe", "You enter card details on Stripe’s checkout page. Blue Date never receives your full card number."],
  [IdentificationCardIcon, "ID checks by Stripe", "Stripe compares your photo ID with a live selfie. Blue Date receives the result."],
  [FileLockIcon, "Private by default", "Database rules check every request. Trade documents and photos awaiting review stay in private storage."],
  [UserCheckIcon, "Reviewed by people", "Our team reviews applications. Access to staff tools depends on role."],
] as const;

export default function SecurityPage() {
  const email = process.env.SUPPORT_EMAIL;
  return (
    <TextPage title="Security and compliance">
      <p className="text-base leading-relaxed text-steel sm:text-lg">How Blue Date protects your account, and how to tell us when something is wrong.</p>
      <h2>How we protect you</h2>
      <ul className="divide-y divide-line rounded-3xl border border-line bg-white px-4 [&>li]:ml-0! [&>li]:list-none!">
        {protections.map(([Icon, title, detail]) => (
          <li key={title} className="flex items-start gap-3 py-4!">
            <span className="grid size-11 shrink-0 place-items-center rounded-[15px] bg-ice text-blue">
              <Icon size={23} weight="duotone" />
            </span>
            <div>
              <p className="text-[15px] font-extrabold text-ink">{title}</p>
              <p className="text-sm leading-6 text-steel">{detail}</p>
            </div>
          </li>
        ))}
      </ul>
      <p className="rounded-2xl bg-mist p-5 text-sm leading-6 text-steel">
        No online service can promise perfect security. Chats aren’t end-to-end encrypted, and our team can review
        reported content. Never share a sign-in code, even with someone who says they work for Blue Date.
      </p>

      <h2>Your rights and our rules</h2>
      <ul>
        <li>Members must be 18 or older and live in the United States.</li>
        <li>
          You can <Link className="font-semibold text-blue underline" href="/settings">download your data or delete your account</Link>. The{" "}
          <Link className="font-semibold text-blue underline" href="/privacy">privacy policy</Link> explains what we keep and who processes it.
        </li>
        <li>
          Renewals, cancellation and refund requests are covered in <Link className="font-semibold text-blue underline" href="/refunds">billing and refunds</Link>.
        </li>
        <li>
          Conduct is covered by the <Link className="font-semibold text-blue underline" href="/guidelines">community guidelines</Link> and{" "}
          <Link className="font-semibold text-blue underline" href="/terms">terms of service</Link>.
        </li>
      </ul>

      <h2 id="complaints" className="scroll-mt-6">
        Make a complaint
      </h2>
      <p>
        Tell us what happened, when, and who was involved. Members can send a complaint through Support and read our
        reply there. If you disagree with a decision, choose “Review a decision” to ask for another look.
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <Link className={btn.primary} href="/support?topic=Safety#new">
          <FlagIcon size={18} /> Report a safety problem
        </Link>
        <Link className="font-bold text-blue" href="/support?topic=Support#new">
          Send another complaint
        </Link>
      </div>
      {email && (
        <p>
          Not a member? Email{" "}
          <a className="font-bold text-blue underline" href={"mailto:" + email}>
            {email}
          </a>
          .
        </p>
      )}
      <p>
        You can also report a scam to the{" "}
        <a className="font-semibold text-blue underline" href="https://reportfraud.ftc.gov/">Federal Trade Commission</a> or an online crime to the{" "}
        <a className="font-semibold text-blue underline" href="https://www.ic3.gov/">FBI’s Internet Crime Complaint Center</a>. In immediate danger, call 911.
      </p>

      <h2>Found a security problem?</h2>
      <p>
        Send the details through <Link className="font-semibold text-blue underline" href="/support?topic=Safety#new">Support</Link>. Please don’t open other
        people’s information or share the problem publicly before we’ve had time to fix it.
      </p>
    </TextPage>
  );
}
