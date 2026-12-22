import Link from "next/link";
import { redirect } from "next/navigation";
import { Logo } from "@/components/ui";
import { getSession } from "@/lib/session";
import { LoginForm } from "./LoginForm";

export const metadata = { title: "Sign in" };

export default async function LoginPage(props: PageProps<"/login">) {
  const sp = await props.searchParams;
  const raw = typeof sp.next === "string" ? sp.next : "/discover";
  const next = raw.startsWith("/") && !raw.startsWith("//") ? raw : "/discover";
  const { user } = await getSession();
  if (user) redirect(next);

  return (
    <div className="bg-blue-gradient relative grid min-h-dvh place-items-center overflow-hidden px-5 py-10">
      {/* pulsing rings like a "people near you" radar */}
      <div className="pointer-events-none absolute top-1/2 left-1/2 size-[640px] -translate-x-1/2 -translate-y-1/2">
        <span className="ring-pulse absolute inset-0 rounded-full border-2 border-white/30" />
        <span className="ring-pulse-delay absolute inset-0 rounded-full border-2 border-white/30" />
      </div>
      <div className="relative w-full max-w-sm">
        <div className="mb-6 flex justify-center">
          <Logo light />
        </div>
        <div className="pop-in rounded-[2rem] bg-white p-7 shadow-card">
          {sp.expired && <p role="alert" className="mb-4 text-sm">That link expired. Request a fresh sign-in link below.</p>}
          <LoginForm /> <span className="block text-sm [&_a]:underline">By joining you agree to the <Link href="/terms">Terms</Link> and <Link href="/guidelines">Community Guidelines</Link>. Read our <Link href="/privacy">Privacy Policy</Link>.</span>
        </div>
      </div>
    </div>
  );
}
