import Link from "next/link";
import Image from "next/image";
import { redirect } from "next/navigation";
import { QuestionIcon } from "@phosphor-icons/react/ssr";
import { Logo } from "@/components/ui";
import { getSession } from "@/lib/session";
import { LoginForm } from "./LoginForm";

export const metadata = { title: "Sign in or join" };

export default async function LoginPage(props: PageProps<"/login">) {
  const sp = await props.searchParams;
  const raw = typeof sp.next === "string" ? sp.next : "/home";
  const next =
    raw.startsWith("/") &&
    !raw.startsWith("//") &&
    !raw.includes("\\") &&
    !Array.from(raw).some((c) => c.charCodeAt(0) < 32)
      ? raw
      : "/home";
  const { user } = await getSession();
  if (user) redirect(next);

  return (
    <div className="min-h-dvh bg-white">
      <div className="mx-auto flex min-h-dvh max-w-7xl flex-col px-5 sm:px-8 lg:px-12">
        <header className="hidden items-center justify-between py-7 md:flex">
          <Logo />
          <Link
            href="/support"
            className="flex min-h-11 items-center gap-2 text-sm font-bold text-ink/75 hover:text-blue"
          >
            <QuestionIcon size={19} /> Need help?
          </Link>
        </header>
        <main className="grid flex-1 md:grid-cols-[1fr_1.04fr] md:items-center md:gap-10 md:pt-5 md:pb-10 lg:gap-16">
          <div className="mx-auto w-full min-w-0 max-w-md md:py-10">
            <LoginForm signup={sp.mode === "signup"} expired={!!sp.expired} next={next} />
          </div>
          <div className="relative isolate hidden h-full max-h-[48rem] min-h-[34rem] overflow-hidden rounded-[2.5rem] bg-ice md:block">
            <Image
              src="/after-work.webp"
              alt=""
              fill
              preload
              sizes="(min-width:1280px) 580px, 48vw"
              className="object-cover object-[51%_32%]"
            />
            <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-[#051537]/95 via-[#051537]/60 to-transparent px-8 pt-40 pb-10 text-white lg:p-12 lg:pt-44">
              <p className="max-w-sm text-balance text-3xl font-extrabold leading-tight tracking-[-.04em] lg:text-[2.65rem]">
                Find love on your schedule.
              </p>
              <p className="mt-3 max-w-sm text-pretty leading-relaxed text-white/90">
                Start with a hello. Pick a time you’re both free. See where it goes.
              </p>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
