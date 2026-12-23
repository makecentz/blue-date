import { redirect } from "next/navigation";
import { Logo } from "@/components/ui";
import { getSession, isStaffOwner } from "@/lib/session";
import { OnboardingForm } from "./OnboardingForm";
import { enabled } from "@/lib/ai-controls";

export const metadata = { title: "Apply" };

export default async function OnboardingPage() {
  const { user, profile } = await getSession();
  if (!user) redirect("/login");
  if (isStaffOwner(user)) redirect("/admin");
  if (profile) redirect(profile.status === "approved" ? "/home" : "/pending");
  return (
    <div className="min-h-dvh bg-mist">
      <div className="mx-auto max-w-6xl px-5 pt-[env(safe-area-inset-top)] pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:px-8 lg:py-8">
        <header className="mb-10 hidden items-center justify-between lg:flex">
          <Logo />
          <form method="post" action="/auth/signout">
            <button className="text-sm font-bold text-blue">Sign out</button>
          </form>
        </header>
        <div>
          <OnboardingForm userId={user.id} screening={await enabled("photo")} />
        </div>
      </div>
    </div>
  );
}
