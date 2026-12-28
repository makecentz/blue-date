import Image from "next/image";
import { redirect } from "next/navigation";
import { SparkleIcon } from "@phosphor-icons/react/ssr";
import { AccessFrame } from "@/components/auth/AccessFrame";
import a from "@/components/auth/access.module.css";
import heart from "@/components/home/glass-heart.png";
import miles from "@/app/(app)/discover/demo/miles.webp";
import maya from "@/app/(app)/discover/demo/maya.webp";
import s from "./login.module.css";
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

  const signup = sp.mode === "signup";
  return (
    <AccessFrame>
      <main className={s.layout}>
        <div className={a.panel}>
          <Image loading="eager" src={heart} alt="" sizes="80px" className={a.corner + " " + s.mobileHeart} />
          <LoginForm signup={signup} expired={!!sp.expired} next={next} />
        </div>
        <aside className={s.story} aria-hidden>
          <div className={s.scene}>
            {signup ? (
              <>
                <div className={s.shot}>
                  <Image loading="eager" src={miles} alt="" fill sizes="(min-width: 1280px) 250px, 20vw" placeholder="blur" />
                </div>
                <div className={s.shot}>
                  <Image loading="eager" src={maya} alt="" fill sizes="(min-width: 1280px) 250px, 20vw" placeholder="blur" />
                </div>
              </>
            ) : (
              <div className={s.shot + " " + s.together}>
                <Image loading="eager" src="/after-work.webp" alt="" fill sizes="(min-width: 1280px) 450px, 34vw" />
              </div>
            )}
            <Image loading="eager" src={heart} alt="" sizes="115px" className={s.heart} />
            <SparkleIcon className={s.spark} weight="fill" />
            <SparkleIcon className={s.spark} weight="fill" />
          </div>
          <p className={s.caption}>
            {signup ? "Find love on" : "Make time for"}{" "}
            <span>
              {signup ? "your schedule." : "each other."}
              <svg viewBox="0 0 468 24" fill="none" preserveAspectRatio="none">
                <path d="M1 19C65 3 318 -11 465 15C473 19 460 20 454 19C287 4 115 12 6 23Q-2 24 1 19Z" fill="currentColor" />
              </svg>
            </span>
          </p>
        </aside>
      </main>
    </AccessFrame>
  );
}
