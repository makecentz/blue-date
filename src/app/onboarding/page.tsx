import { redirect } from "next/navigation";
import { getSession, isStaffOwner } from "@/lib/session";
import { OnboardingForm } from "./OnboardingForm";
import { enabled } from "@/lib/ai-controls";

export const metadata = { title: "Apply" };

export default async function OnboardingPage() {
  const { user, profile } = await getSession();
  if (!user) redirect("/login");
  if (isStaffOwner(user)) redirect("/admin");
  if (profile) redirect(profile.status === "approved" ? "/home" : "/pending");
  return <OnboardingForm userId={user.id} screening={await enabled("photo")} />;
}
