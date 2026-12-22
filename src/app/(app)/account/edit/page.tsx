import Link from "next/link";
import { requireMember } from "@/lib/session";
import { type Details } from "@/lib/profile-details";
import Editor from "./Editor";

export const metadata = { title: "Edit profile" };

export default async function EditPage() {
  const { profile, supabase } = await requireMember();
  const { data } = await supabase
    .from("blue_date_profile_details")
    .select("*")
    .eq("user_id", profile.id)
    .maybeSingle<Details>()
    .throwOnError();
  const {
    photos,
    display_name,
    trade,
    city,
    state,
    bio,
    interested_in,
    relationship_goal,
    wants_kids,
    prompts,
    schedule,
    availability,
  } = profile;
  return (
    <>
      <Link className="text-sm font-bold text-blue" href="/account">
        Back to account
      </Link>
      <h1 className="mt-3 mb-6 text-3xl font-extrabold tracking-tight">Edit profile</h1>
      <Editor
        member={{
          photos,
          display_name,
          trade,
          city,
          state,
          bio,
          interested_in,
          relationship_goal,
          wants_kids,
          prompts,
          schedule,
          availability,
        }}
        details={data}
      />
    </>
  );
}
