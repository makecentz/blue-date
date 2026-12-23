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
    <Editor
      previewOnly={process.env.NODE_ENV === "development" && !process.env.SUPABASE_SERVICE_ROLE_KEY}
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
  );
}
