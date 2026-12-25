import Link from "next/link";
import { TextPage } from "@/components/TextPage";
import { btn } from "@/components/ui";

export const metadata = { title: "Account deleted" };

export default async function Deleted({ searchParams }: PageProps<"/delete-account/done">) {
  const keptEmail = (await searchParams).email === "1";
  return (
    <TextPage title="Account deleted">
      <p role="status">Your Blue Date profile, photos, matches and messages have been deleted.</p>
      {keptEmail && (
        <p>
          Your sign-in email may also be used by another service that shares our login system. Our team will check and
          remove it if it isn’t.
        </p>
      )}
      <Link href="/" className={btn.primary}>Back to Blue Date</Link>
    </TextPage>
  );
}
