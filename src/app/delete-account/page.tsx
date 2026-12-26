import Link from "next/link";
import { redirect } from "next/navigation";
import { TextPage } from "@/components/TextPage";
import { getSession } from "@/lib/session";
import { DeleteForm } from "./DeleteForm";

export const metadata = { title: "Delete my account" };

export default async function DeleteAccount({ searchParams }: PageProps<"/delete-account">) {
  const { user, profile } = await getSession();
  if (!user) redirect("/login?next=/delete-account");
  if ((await searchParams).review === "1")
    return (
      <TextPage title="Delete my account">
        <p role="status">
          We’ve received your request. Our team needs to check your account before it’s deleted, and we’ll reply in{" "}
          <Link href="/support#cases" className="font-bold text-blue">Support</Link>. Any paid membership continues
          until then unless you cancel it.
        </p>
      </TextPage>
    );
  return (
    <TextPage title="Delete my account">
      <p className="font-bold text-red-800">This permanently deletes your Blue Date account. It can’t be undone.</p>
      <ul>
        <li>Your profile, photos, videos, trade proof and ID check are deleted.</li>
        <li>Your matches, likes, date plans and all messages are deleted, including for the people you matched with.</li>
        {profile && profile.tier !== "free" && (
          <li><strong>Your membership ends now, without an automatic refund.</strong></li>
        )}
        {profile && profile.coins > 0 && (
          <li><strong>You’ll lose your {profile.coins} {profile.coins === 1 ? "coin" : "coins"}.</strong></li>
        )}
        <li>We keep payment records and past support messages, without your profile.</li>
      </ul>
      {profile?.status === "approved" && (
        <p>
          Want a copy first?{" "}
          <a download href="/settings/export" className="font-bold text-blue">Download my data</a>
        </p>
      )}
      <DeleteForm />
    </TextPage>
  );
}
