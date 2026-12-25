import Link from "next/link";
import { SettingsHeader } from "../Rows";
import { EyeSlashIcon, QuestionIcon, LockKeyIcon } from "@phosphor-icons/react/ssr";
import { requireMember } from "@/lib/session";
import { createServiceClient } from "@/lib/supabase/server";
import { ContactList } from "./ContactList";

export const metadata = { title: "Hide contacts" };

export default async function Contacts() {
  const { profile } = await requireMember();
  const unavailable = !process.env.SUPABASE_SERVICE_ROLE_KEY;
  const { data, error } = unavailable ? { data: [], error: null } : await createServiceClient()
    .from("blue_date_hidden_contacts")
    .select("id,label,created_at")
    .eq("member", profile.id)
    .order("created_at", { ascending: false });
  return (
    <div className="space-y-6">
      <SettingsHeader title="Hidden contacts" icon={<a href="#explained" aria-label="How this works"><QuestionIcon size={22} /></a>} />
      <header>
        <div className="bg-blue-gradient mb-5 grid size-20 place-items-center rounded-[28px] text-white shadow-card">
          <EyeSlashIcon size={40} />
        </div>
        <h2 className="text-[1.65rem] leading-tight font-extrabold tracking-tight">Keep your circles apart</h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-steel">
          Use an exact email address to keep your profiles out of each other’s searches and conversations. This
          applies to current and future Blue Date profiles.
        </p>
      </header>
      {error ? (
        <p role="alert">We couldn’t load your private list. Refresh to try again.</p>
      ) : (
        <ContactList items={data ?? []} unavailable={unavailable} />
      )}
      <section id="explained" className="scroll-mt-24 space-y-3 rounded-3xl bg-ice p-5 text-sm leading-relaxed text-navy sm:p-6">
        <h2 className="flex items-center gap-2 font-extrabold">
          <LockKeyIcon size={20} /> How this works
        </h2>
        <p>
          We compare a protected fingerprint of the address to the email used when a profile is created or
          approved. We don’t send a notification or tell you whether the address belongs to a member. Your list
          stores the fingerprint and your private label.
        </p>
        <p>
          An alternate address or alias won’t match. Hiding a contact also hides existing matches, chat history and
          date plans between you. It revokes private album access in both directions, even if you later unhide the
          address. It doesn’t cancel plans or remove copies someone already saved.
        </p>
        <p>
          Remove an entry to stop hiding that address.{" "}
          <Link href="/settings#privacy" className="font-bold underline">
            Manual blocks
          </Link>{" "}
          still apply.
        </p>
      </section>
    </div>
  );
}
