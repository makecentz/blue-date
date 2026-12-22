import { redirect } from "next/navigation";
import { Logo } from "@/components/ui";
import { getSession, isStaffOwner } from "@/lib/session";
import { OnboardingForm } from "./OnboardingForm";

export const metadata = { title: "Apply" };

export default async function OnboardingPage() {
  const { user, profile } = await getSession();
  if (!user) redirect("/login");
  if (isStaffOwner(user)) redirect("/admin");
  if (profile) redirect(profile.status === "approved" ? "/discover" : "/pending");
  return (
    <div className="min-h-dvh bg-mist">
      <div className="mx-auto max-w-md px-5 py-6">
        <Logo />
        <div className="mt-6">
          <OnboardingForm userId={user.id} />
        </div>
      </div>
    </div>
  );
}
